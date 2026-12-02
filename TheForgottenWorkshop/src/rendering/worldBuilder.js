// WorldBuilder: turns topology + bindings into real 3D modular geometry.
// Tiles become floor/wall/ceiling meshes, door thresholds are built from neighbour edges,
// decor is placed at world anchors. Geometry is merged per (chunk, material) for mobile
// draw-call budgets while keeping frustum culling per chunk.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bindRoom } from '../dungeon/binding.js';
import { DIRS, cellKey } from '../dungeon/grid.js';
import { Rng, deriveSeed } from '../core/rng.js';

export const WORLD = Object.freeze({ TILE: 4, HEIGHT: 3.2, EYE: 1.55, DOOR_W: 2.0, DOOR_H: 2.4, WALL_T: 0.32 });
const T = WORLD.TILE;
const H = WORLD.HEIGHT;
const CHUNK = 3;

export const dirVec = (d) => new THREE.Vector3(DIRS[d].dx, 0, DIRS[d].dy);
export const rightVec = (d) => new THREE.Vector3(-DIRS[d].dy, 0, DIRS[d].dx);
export const tileCenter = (x, y) => new THREE.Vector3(x * T, 0, y * T);
export const yawOf = (d) => -d * Math.PI / 2;

const DOOR_TINT = { plank: '#c8a27a', painted: '#6f9c94', curtain: '#ffffff', arch: '#ffffff', gate: '#ffffff' };
const WALL_TINTS = ['#ffffff', '#f1e6d8', '#e6efe9', '#f5e2d2'];
const FLOOR_TINTS = ['#ffffff', '#f2e4d2', '#e9dccb', '#fbeede'];

function smooth01(e0, e1, x) { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

/** Remap a geometry's UVs into [u0,u1]x[v0,v1]. */
function remapUV(geom, u0, u1, v0, v1) {
  const uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  uv.needsUpdate = true;
  return geom;
}

export class WorldBuilder {
  constructor({ assets, decorSet, roomKinds, profile }) {
    this.assets = assets;
    this.decorSet = decorSet;
    this.roomKinds = roomKinds;
    this.profile = profile;
    this.materials = this.#makeMaterials();
  }

  #makeMaterials() {
    const a = this.assets;
    const lam = (map, extra = {}) => new THREE.MeshLambertMaterial({ map, vertexColors: true, ...extra });
    return {
      floor: lam(a.tex('tex_floor')),
      wall: lam(a.tex('tex_wall')),
      ceiling: lam(a.tex('tex_ceiling')),
      trim: lam(a.tex('tex_trim')),
      crate: lam(a.tex('tex_crate')),
      fabric: lam(a.tex('tex_fabric'), { side: THREE.DoubleSide }),
      blocks: lam(a.tex('tex_blocks')),
      door: lam(a.tex('tex_door')),
      metal: lam(a.tex('tex_metal')),
      cutout: lam(a.atlas.texture, { alphaTest: 0.5, side: THREE.DoubleSide }),
      unlit: new THREE.MeshBasicMaterial({ map: a.atlas.texture, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true, fog: true }),
      glow: new THREE.MeshBasicMaterial({ map: a.atlas.texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexColors: true, fog: true }),
    };
  }

  /**
   * Build the complete world for a topology.
   * @returns {{group:THREE.Group, lightAnchors:THREE.Vector3[], stats:object, bindings:object, dispose:Function}}
   */
  build(topo) {
    const t0 = performance.now();
    this.topo = topo;
    this.byKey = new Map(topo.rooms.map((r) => [cellKey(r.x, r.y), r]));
    this.buckets = new Map();
    this.lightAnchors = [];
    this.cornerPosts = new Set();
    this.bindings = {};
    this.gateMeshes = [];
    for (const room of topo.rooms) {
      const binding = bindRoom(topo.seed, topo.biome, room, this.decorSet);
      this.bindings[room.id] = binding;
      this.#buildTile(room, binding);
    }
    for (const room of topo.rooms) {
      for (const d of [1, 2]) {
        if (!room.edges[d]) continue;
        const n = this.byKey.get(cellKey(room.x + DIRS[d].dx, room.y + DIRS[d].dy));
        if (n) this.#buildBoundary(room, n, d);
      }
    }
    const group = new THREE.Group();
    group.name = 'world';
    let meshes = 0, tris = 0;
    for (const [key, list] of this.buckets) {
      const [chunk, matName] = key.split('|');
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (!merged) throw new Error(`merge failed for ${key}`);
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, this.materials[matName]);
      mesh.name = `chunk:${chunk}:${matName}`;
      mesh.matrixAutoUpdate = false;
      mesh.renderOrder = matName === 'glow' ? 2 : 0;
      group.add(mesh);
      meshes++;
      tris += (merged.index ? merged.index.count : merged.attributes.position.count) / 3;
    }
    for (const gm of this.gateMeshes) group.add(gm);
    const gates = new Map(this.gateMeshes.map((g) => [g.userData.gateId, g]));
    const stats = { meshes: meshes + this.gateMeshes.length * 2, triangles: Math.round(tris), tiles: topo.rooms.length, lights: this.lightAnchors.length, buildMs: Math.round(performance.now() - t0) };
    this.buckets = null;
    return {
      group,
      lightAnchors: this.lightAnchors,
      stats,
      bindings: this.bindings,
      gates,
      dispose: () => group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }),
    };
  }

  disposeMaterials() { for (const m of Object.values(this.materials)) m.dispose(); }

  // ---------------------------------------------------------------- helpers
  #chunkOf(room) { return `${Math.floor(room.x / CHUNK)},${Math.floor(room.y / CHUNK)}`; }

  /** Add a transformed copy of geom to a bucket with per-vertex colour (tint * ao(worldPos)). */
  #add(room, mat, geom, matrix, tint = '#ffffff', ao = null) {
    const g = geom.index ? geom.clone() : geom.clone();
    g.applyMatrix4(matrix);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color(tint);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const k = ao ? ao(v) : 1;
      col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name);
    const key = `${this.#chunkOf(room)}|${mat}`;
    if (!this.buckets.has(key)) this.buckets.set(key, []);
    this.buckets.get(key).push(g);
  }

  #m(pos, rotY = 0, scale = 1, rotX = 0, rotZ = 0) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ, 'YXZ'));
    const s = typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : scale;
    return new THREE.Matrix4().compose(pos, q, s);
  }

  /** Ambient-occlusion style darkening near closed walls and the floor of a tile. */
  #aoFor(room) {
    const cx = room.x * T, cz = room.y * T;
    const closed = [0, 1, 2, 3].filter((d) => !room.edges[d]);
    return (p) => {
      let k = 1;
      for (const d of closed) {
        const dist = d === 0 ? p.z - (cz - T / 2) : d === 2 ? (cz + T / 2) - p.z : d === 1 ? (cx + T / 2) - p.x : p.x - (cx - T / 2);
        k *= 0.62 + 0.38 * smooth01(0, 1.3, dist);
      }
      if (p.y > 0.01 && p.y < H - 0.01) k *= 0.6 + 0.4 * smooth01(0, 1.1, p.y);
      if (p.y >= H - 0.01) k *= 0.8;
      return k;
    };
  }

  // ---------------------------------------------------------------- tile
  #buildTile(room, binding) {
    const c = tileCenter(room.x, room.y);
    const ao = this.#aoFor(room);
    const v = binding.variant;
    const special = room.kind !== 'corridor';
    // Floor (subdivided for vertex AO)
    const floor = new THREE.PlaneGeometry(T, T, 6, 6);
    this.#add(room, 'floor', floor, this.#m(c.clone(), (room.x + room.y) % 2 ? Math.PI / 2 : 0, 1, -Math.PI / 2), FLOOR_TINTS[v.floorTint], ao);
    // Ceiling
    const ceil = new THREE.PlaneGeometry(T, T, 2, 2);
    this.#add(room, 'ceiling', ceil, this.#m(new THREE.Vector3(c.x, H, c.z), 0, 1, Math.PI / 2), '#d8ccc0', ao);
    // Walls + baseboards + crown on closed sides
    const wallGeo = new THREE.PlaneGeometry(T, H, 6, 3);
    const base = new THREE.BoxGeometry(T, 0.18, 0.06);
    const crown = new THREE.BoxGeometry(T, 0.14, 0.1);
    for (let d = 0; d < 4; d++) {
      if (room.edges[d]) continue;
      const dv = dirVec(d);
      const wp = c.clone().addScaledVector(dv, T / 2);
      this.#add(room, 'wall', wallGeo, this.#m(new THREE.Vector3(wp.x, H / 2, wp.z), yawOf(d)), WALL_TINTS[v.wallTint], ao);
      this.#add(room, 'trim', base, this.#m(new THREE.Vector3(wp.x - dv.x * 0.03, 0.09, wp.z - dv.z * 0.03), yawOf(d)), '#c8b8a8');
      this.#add(room, 'trim', crown, this.#m(new THREE.Vector3(wp.x - dv.x * 0.05, H - 0.07, wp.z - dv.z * 0.05), yawOf(d)), '#a89888');
      // corner posts at both wall ends (deduplicated in global corner space)
      const r = rightVec(d);
      for (const s of [-1, 1]) {
        const cp = wp.clone().addScaledVector(r, (s * T) / 2);
        const key = `${Math.round(cp.x * 10)},${Math.round(cp.z * 10)}`;
        if (this.cornerPosts.has(key)) continue;
        this.cornerPosts.add(key);
        this.#add(room, 'trim', new THREE.BoxGeometry(0.2, H, 0.2), this.#m(new THREE.Vector3(cp.x, H / 2, cp.z)), '#ffffff');
      }
    }
    // Ceiling beam across the tile
    const axis = v.beam ? 0 : Math.PI / 2;
    this.#add(room, 'trim', new THREE.BoxGeometry(T, 0.24, 0.28), this.#m(new THREE.Vector3(c.x, H - 0.12, c.z), axis), '#d8c8b8');
    // Rug for special rooms
    if (special && room.kind !== 'boss') {
      const rug = remapUV(new THREE.PlaneGeometry(2.2, 1.5), ...(room.kind === 'safe' ? [0, 0.5, 0.5, 1] : room.kind === 'workshop' ? [0.5, 1, 0, 0.5] : [0, 0.5, 0, 0.5]));
      this.#add(room, 'fabric', rug, this.#m(new THREE.Vector3(c.x, 0.012, c.z), (room.x * 7 + room.y) % 2 ? 0 : Math.PI / 2, 1, -Math.PI / 2), '#b8a8a0');
    }
    if (room.kind === 'boss') this.#buildBossChamber(room, c);
    for (const p of binding.decor) this.#placeDecor(room, c, p);
  }

  #buildBossChamber(room, c) {
    // Phase 04 arena: the Keeper's sorting floor. A raised round dais, a brass sorting ring, four
    // pillars of stacked toy blocks, a bell frame hanging over the dais and shelves of collected toys
    // against the closed walls. The boss billboard itself stands on the dais (ActorStage).
    this.#add(room, 'fabric', new THREE.CylinderGeometry(1.75, 1.85, 0.08, 28), this.#m(c.clone().setY(0.04)), '#6a2030');
    this.#add(room, 'metal', new THREE.CylinderGeometry(1.32, 1.32, 0.03, 28, 1, true), this.#m(c.clone().setY(0.09)), '#e0c050');
    this.#add(room, 'metal', new THREE.CylinderGeometry(0.5, 0.5, 0.03, 18), this.#m(c.clone().setY(0.095)), '#8a6a20');
    for (let k = 0; k < 4; k++) {
      const diag = dirVec(k).add(dirVec((k + 1) % 4));
      const base = c.clone().addScaledVector(diag, T / 2 - 0.42);
      for (let i = 0; i < 4; i++) {
        const s = 0.42 - i * 0.04;
        const g = new THREE.BoxGeometry(s, s, s);
        const cell = (k * 4 + i) % 8;
        remapUV(g, (cell % 4) * 0.25, (cell % 4) * 0.25 + 0.25, Math.floor(cell / 4) ? 0 : 0.5, Math.floor(cell / 4) ? 0.5 : 1);
        let y = 0; for (let j = 0; j < i; j++) y += 0.42 - j * 0.04;
        this.#add(room, 'blocks', g, this.#m(base.clone().setY(y + s / 2), (k + i) * 0.4), '#ffffff');
      }
    }
    // bell frame over the far half of the dais
    const back = c.clone().addScaledVector(dirVec(this.#closedSide(room)), 0.9);
    this.#add(room, 'trim', new THREE.BoxGeometry(2.4, 0.14, 0.14), this.#m(back.clone().setY(H - 0.45)), '#c8b8a8');
    for (const sx of [-1.15, 1.15]) this.#add(room, 'trim', new THREE.BoxGeometry(0.12, H - 0.45, 0.12), this.#m(back.clone().addScaledVector(rightVec(this.#closedSide(room)), sx).setY((H - 0.45) / 2)), '#c8b8a8');
    this.#add(room, 'metal', new THREE.ConeGeometry(0.32, 0.5, 14, 1, true), this.#m(back.clone().setY(H - 0.8)), '#e0b040');
    this.#add(room, 'metal', new THREE.SphereGeometry(0.07, 8, 6), this.#m(back.clone().setY(H - 1.08)), '#8a6a20');
    // collected toys on the closed walls (never on a doorway)
    const sprites = ['cut_toy_pile', 'cut_marionette', 'cut_tin_soldier', 'cut_drum_banner'];
    [0, 1, 2, 3].filter((d) => !room.edges[d]).forEach((d, i) => {
      const wall = c.clone().addScaledVector(dirVec(d), T / 2 - 0.25);
      this.#add(room, 'trim', new THREE.BoxGeometry(2.0, 0.06, 0.36), this.#m(wall.clone().setY(1.25), yawOf(d)), '#d8c8b8');
      this.#sprite(room, sprites[i % sprites.length], 1.1, 1.1, wall.clone().setY(1.28 + 0.53), yawOf(d), 'cutout', '#c8b8c0');
      this.#sprite(room, sprites[(i + 2) % sprites.length], 1.0, 1.0, wall.clone().addScaledVector(rightVec(d), 0.7).setY(0.5), yawOf(d), 'cutout', '#b8a8b0');
    });
  }

  #closedSide(room) { const d = [0, 1, 2, 3].find((k) => !room.edges[k] && room.edges[(k + 2) % 4]); return d ?? [0, 1, 2, 3].find((k) => !room.edges[k]) ?? 0; }

  #sprite(room, id, w, h, pos, rotY, mat = 'cutout', tint = '#ffffff') {
    const r = this.assets.rect(id);
    const g = remapUV(new THREE.PlaneGeometry(w, h), r[0], r[2], r[1], r[3]);
    this.#add(room, mat, g, this.#m(pos, rotY), tint);
  }

  #placeDecor(room, c, p) {
    const rng = new Rng(deriveSeed(this.topo.seed, 'decorPresentation', room.x, room.y, p.decorId));
    if (p.anchor === 'corner') return this.#placeCorner(room, c, p, rng);
    if (p.anchor === 'ceilingCorner') return this.#placeCobweb(room, c, p);
    if (p.anchor === 'ceiling') return this.#placeCeiling(room, c, p, rng);
    const d = p.side;
    const dv = dirVec(d);
    const inward = dv.clone().negate();
    const r = rightVec(d);
    const wall = c.clone().addScaledVector(dv, T / 2);
    const along = (p.slot + p.jitter) * (T / 4.4);
    const at = (off, y, side = along) => wall.clone().addScaledVector(inward, off).addScaledVector(r, side).setY(y);
    const yaw = yawOf(d);
    switch (p.builder) {
      case 'sconce': {
        const s = p.high ? 0 : along;
        this.#sprite(room, 'sconce_lantern', 0.62, 0.62, at(0.04, 2.0, s), yaw, 'unlit');
        const glowPos = at(0.22, 2.08, s);
        if (this.profile.glow) {
          const gr = this.assets.rect('lantern_glow');
          for (const extra of [0, Math.PI / 2]) {
            const g = remapUV(new THREE.PlaneGeometry(1.5, 1.5), gr[0], gr[2], gr[1], gr[3]);
            this.#add(room, 'glow', g, this.#m(glowPos, yaw + extra), '#c08040');
          }
        }
        this.lightAnchors.push(at(0.55, 2.0, s));
        break;
      }
      case 'shelf': {
        const w = 1.5;
        const boards = [0.85, 1.6];
        boards.forEach((by, i) => {
          this.#add(room, 'trim', new THREE.BoxGeometry(w, 0.06, 0.4), this.#m(at(0.2, by), yaw), '#ffffff');
          for (const s of [-0.6, 0.6]) this.#add(room, 'trim', new THREE.BoxGeometry(0.05, 0.22, 0.32), this.#m(at(0.16, by - 0.13, along + s), yaw), '#e0d0c0');
          const sp = i === 0 ? p.art[0] : p.art[1] || p.art[0];
          this.#sprite(room, sp, 1.36, 1.36, at(0.22, by + 0.03 + 0.68 - 0.109), yaw);
        });
        break;
      }
      case 'crates': {
        const n = rng.int(1, 3);
        let y = 0;
        for (let i = 0; i < n; i++) {
          const s = 0.85 - i * 0.12 + rng.range(-0.05, 0.05);
          this.#add(room, 'crate', new THREE.BoxGeometry(s, s, s), this.#m(at(0.5 + rng.range(-0.04, 0.04), y + s / 2, along + rng.range(-0.12, 0.12)), yaw + rng.range(-0.25, 0.25)), i % 2 ? '#e8d8c8' : '#ffffff');
          y += s;
        }
        break;
      }
      case 'fabricRolls': {
        const n = rng.int(3, 4);
        for (let i = 0; i < n; i++) {
          const q = rng.int(0, 3);
          const g = remapUV(new THREE.CylinderGeometry(0.13, 0.13, rng.range(1.3, 1.75), 10, 1), (q % 2) * 0.5, (q % 2) * 0.5 + 0.5, Math.floor(q / 2) * 0.5, Math.floor(q / 2) * 0.5 + 0.5);
          const h = g.parameters.height;
          const tilt = rng.range(0.08, 0.18);
          const pos = at(0.28 + i * 0.02, h / 2 * Math.cos(tilt), along + (i - (n - 1) / 2) * 0.3);
          this.#add(room, 'fabric', g, this.#m(pos, yaw, 1, -tilt, rng.range(-0.08, 0.08)), '#ffffff');
        }
        break;
      }
      case 'cutout': {
        const [w, h] = p.size || [1, 1];
        const sc = 1 + rng.range(-0.06, 0.06);
        const centerpiece = p.decorId.startsWith('center_');
        // In fight rooms the centerpiece stands flush against the wall and off to one side, behind the
        // combat staging line, so it can never cover an enemy or its part targets.
        const fightRoom = ['combat', 'elite'].includes(room.kind);
        const inward = centerpiece ? (fightRoom ? 0.1 : 0.45) : 0.3;
        const side = centerpiece ? (fightRoom ? (room.x + room.y) % 2 ? 1.45 : -1.45 : 0) : along;
        this.#sprite(room, p.art[0], w * sc * 1.1, h * sc * 1.1, at(inward, (h * sc * 1.1) / 2 - 0.02, side), yaw + rng.range(-0.08, 0.08));
        break;
      }
      case 'painting': {
        const [w, h] = p.size || [1, 0.8];
        this.#sprite(room, p.art[0], w * 1.15, w * 1.15, at(0.03, 1.95), yaw, 'cutout', '#f0e6e0');
        break;
      }
      case 'chest': {
        const base = at(0.6, 0.28, 0);
        this.#add(room, 'crate', new THREE.BoxGeometry(1.3, 0.56, 0.8), this.#m(base, yaw), '#ffffff');
        this.#add(room, 'crate', new THREE.CylinderGeometry(0.4, 0.4, 1.3, 10, 1, false, 0, Math.PI), this.#m(base.clone().setY(0.56), yaw + Math.PI / 2, 1, 0, Math.PI / 2), '#e8d0b8');
        for (const s of [-0.45, 0.45]) this.#add(room, 'metal', new THREE.BoxGeometry(0.08, 0.62, 0.84), this.#m(base.clone().addScaledVector(r, s), yaw), '#ffffff');
        this.#add(room, 'metal', new THREE.BoxGeometry(0.16, 0.2, 0.06), this.#m(at(0.18, 0.46, 0), yaw), '#ffe8a0');
        break;
      }
      case 'workbench': {
        const top = at(0.55, 0.86, 0);
        this.#add(room, 'trim', new THREE.BoxGeometry(2.0, 0.1, 0.9), this.#m(top, yaw), '#ffe8d0');
        for (const sx of [-0.9, 0.9]) for (const sz of [-0.36, 0.36]) this.#add(room, 'trim', new THREE.BoxGeometry(0.1, 0.82, 0.1), this.#m(top.clone().addScaledVector(r, sx).addScaledVector(inward, sz).setY(0.41), yaw), '#ffffff');
        this.#add(room, 'metal', new THREE.BoxGeometry(0.3, 0.2, 0.24), this.#m(top.clone().addScaledVector(r, 0.75).setY(1.0), yaw), '#ffffff');
        this.#sprite(room, 'cut_pegboard', 1.6, 1.6, at(0.03, 1.85, 0), yaw);
        this.#sprite(room, 'shelf_jars', 1.1, 1.1, at(0.6, 0.91 + 0.55 - 0.09, -0.35), yaw);
        break;
      }
      default:
        throw new Error(`Unknown decor builder ${p.builder}`);
    }
  }

  #placeCorner(room, c, p, rng) {
    const a = p.corner, b = (p.corner + 1) % 4;
    const diag = dirVec(a).add(dirVec(b));
    const pos = c.clone().addScaledVector(diag, T / 2 - 0.62);
    const yaw = Math.atan2(-diag.x, -diag.z);
    switch (p.builder) {
      case 'barrel': {
        this.#add(room, 'crate', new THREE.CylinderGeometry(0.36, 0.4, 0.95, 12), this.#m(pos.clone().setY(0.475), rng.range(0, 6)), '#d8c0a0');
        for (const y of [0.18, 0.77]) this.#add(room, 'metal', new THREE.CylinderGeometry(0.41, 0.41, 0.06, 12), this.#m(pos.clone().setY(y)), '#ffffff');
        break;
      }
      case 'blocks': {
        const n = rng.int(3, 5);
        for (let i = 0; i < n; i++) {
          const s = 0.32;
          const g = new THREE.BoxGeometry(s, s, s);
          const cell = rng.int(0, 7);
          remapUV(g, (cell % 4) * 0.25, (cell % 4) * 0.25 + 0.25, Math.floor(cell / 4) ? 0 : 0.5, Math.floor(cell / 4) ? 0.5 : 1);
          const stack = i >= 3 ? 1 : 0;
          const off = new THREE.Vector3(rng.range(-0.3, 0.3), s / 2 + stack * s, rng.range(-0.3, 0.3));
          this.#add(room, 'blocks', g, this.#m(pos.clone().add(off), rng.range(0, 6)), '#ffffff');
        }
        break;
      }
      default: {
        const [w, h] = p.size || [1, 1];
        this.#sprite(room, p.art[0], w * 1.15, w * 1.15, pos.clone().setY((w * 1.15) / 2 - 0.02), yaw);
      }
    }
  }

  #placeCobweb(room, c, p) {
    const a = p.corner, b = (p.corner + 1) % 4;
    const diag = dirVec(a).add(dirVec(b));
    const pos = c.clone().addScaledVector(diag, T / 2 - 0.45).setY(H - 0.5);
    const yaw = Math.atan2(-diag.x, -diag.z);
    this.#sprite(room, 'cut_cobweb', 1.3, 1.3, pos, yaw, 'cutout', '#d8d0c8');
  }

  #placeCeiling(room, c, p, rng) {
    // Ceiling decor hangs across an open axis of the tile.
    const open = [0, 1, 2, 3].filter((d) => room.edges[d]);
    const d = open.length ? open[p.axis % open.length] : 0;
    const yaw = yawOf(d);
    if (p.builder === 'bunting') {
      this.#sprite(room, 'cut_bunting', T * 0.96, T * 0.96, c.clone().addScaledVector(dirVec(d), rng.range(-0.8, 0.8)).setY(H - T * 0.96 * 0.5 + 0.12), yaw);
    } else {
      const [w, h] = p.size || [0.7, 1.2];
      const side = rightVec(d).multiplyScalar(rng.chance(0.5) ? 1.25 : -1.25);
      this.#sprite(room, p.art[0], h, h, c.clone().add(side).setY(H - h / 2 - 0.05), yaw);
    }
  }

  // ---------------------------------------------------------------- boundaries / doors
  #buildBoundary(a, b, d) {
    const ca = tileCenter(a.x, a.y);
    const dv = dirVec(d);
    const r = rightVec(d);
    const bp = ca.clone().addScaledVector(dv, T / 2);
    const yaw = yawOf(d);
    const specialA = a.kind !== 'corridor';
    const specialB = b.kind !== 'corridor';
    if (!specialA && !specialB) {
      // structural lintel beam marks the tile rhythm in corridors
      this.#add(a, 'trim', new THREE.BoxGeometry(T, 0.26, 0.3), this.#m(new THREE.Vector3(bp.x, H - 0.13, bp.z), yaw), '#e8d8c8');
      return;
    }
    // Door is styled by the special room it leads into (B preferred, entrance/boss override).
    const roomSide = b.kind === 'boss' || (specialB && !(a.kind === 'boss')) ? b : a;
    const kindDef = this.roomKinds[roomSide.kind];
    const style = kindDef.door || 'plank';
    const intoSign = roomSide === b ? 1 : -1; // +dv points into B
    const ao = this.#aoFor(a);
    const wt = WORLD.WALL_T, dw = WORLD.DOOR_W, dh = WORLD.DOOR_H;
    const sw = (T - dw) / 2;
    // side panels and lintel (wall material, UVs mapped to look continuous)
    for (const s of [-1, 1]) {
      const g = remapUV(new THREE.BoxGeometry(sw, H, wt), 0, sw / T, 0, 1);
      this.#add(a, 'wall', g, this.#m(new THREE.Vector3(bp.x, H / 2, bp.z).addScaledVector(r, s * (dw / 2 + sw / 2)), yaw), '#f0e4d8', ao);
    }
    const lint = remapUV(new THREE.BoxGeometry(dw, H - dh, wt), 0.25, 0.75, dh / H, 1);
    this.#add(a, 'wall', lint, this.#m(new THREE.Vector3(bp.x, dh + (H - dh) / 2, bp.z), yaw), '#f0e4d8');
    // frame trim
    for (const s of [-1, 1]) this.#add(a, 'trim', new THREE.BoxGeometry(0.2, dh, wt + 0.08), this.#m(new THREE.Vector3(bp.x, dh / 2, bp.z).addScaledVector(r, s * (dw / 2 + 0.06)), yaw), '#ffffff');
    this.#add(a, 'trim', new THREE.BoxGeometry(dw + 0.52, 0.24, wt + 0.1), this.#m(new THREE.Vector3(bp.x, dh + 0.1, bp.z), yaw), '#ffffff');
    this.#add(a, 'trim', new THREE.BoxGeometry(dw, 0.05, wt + 0.14), this.#m(new THREE.Vector3(bp.x, 0.025, bp.z), yaw), '#c8b8a8');
    if (style === 'arch') {
      for (let i = 0; i < 5; i++) {
        const ang = (i / 4) * Math.PI;
        const pos = new THREE.Vector3(bp.x, dh - 0.2 + Math.sin(ang) * 0.28, bp.z).addScaledVector(r, Math.cos(ang) * (dw / 2 - 0.1));
        this.#add(a, 'trim', new THREE.BoxGeometry(0.42, 0.18, wt + 0.12), this.#m(pos, yaw, 1, 0, -Math.cos(ang) * 0.9 * (i === 2 ? 0 : 1)), '#f0e0d0');
      }
    }
    if (style === 'plank' || style === 'painted') {
      for (const s of [-1, 1]) {
        // Leaves are swung open into the room and rest almost flat against the door wall.
        const lw = dw / 2 - 0.04;
        const swing = 0.32;
        const center = new THREE.Vector3(bp.x, (dh - 0.06) / 2, bp.z)
          .addScaledVector(r, s * (dw / 2 + Math.cos(swing) * lw / 2))
          .addScaledVector(dv, intoSign * (wt / 2 + 0.05 + Math.sin(swing) * lw / 2));
        this.#add(a, 'door', new THREE.BoxGeometry(lw, dh - 0.06, 0.07), this.#m(center, yaw + s * intoSign * swing), DOOR_TINT[style]);
      }
    } else if (style === 'curtain') {
      for (const s of [-1, 1]) {
        const g = remapUV(new THREE.PlaneGeometry(0.55, dh - 0.1, 3, 1), 0.5, 1, 0.5, 1);
        const pos = new THREE.Vector3(bp.x, (dh - 0.1) / 2 + 0.05, bp.z).addScaledVector(r, s * (dw / 2 - 0.3)).addScaledVector(dv, intoSign * (wt / 2 + 0.06));
        this.#add(a, 'fabric', g, this.#m(pos, yaw + s * 0.35), '#d8b0b0');
      }
      this.#add(a, 'metal', new THREE.CylinderGeometry(0.03, 0.03, dw + 0.2, 6), this.#m(new THREE.Vector3(bp.x, dh - 0.05, bp.z).addScaledVector(dv, intoSign * (wt / 2 + 0.06)), yaw, 1, 0, Math.PI / 2), '#ffffff');
    } else if (style === 'gate') {
      // The boss gate is a separate (non-merged) portcullis so it can rise when the elite falls.
      const gate = this.topo.gates.find((g) => (g.from === a.id && g.to === b.id) || (g.from === b.id && g.to === a.id));
      const r0 = this.assets.rect('cut_gate');
      const grp = new THREE.Group();
      for (const [off, rot] of [[0, 0], [0.01, Math.PI]]) {
        const g = remapUV(new THREE.PlaneGeometry(dw, dh), r0[0], r0[2], r0[1], r0[3]);
        const m = new THREE.Mesh(g, this.materials.cutout);
        m.position.copy(new THREE.Vector3(bp.x, dh / 2, bp.z).addScaledVector(dv, off));
        m.rotation.y = yaw + rot;
        grp.add(m);
      }
      grp.userData = { gateId: gate?.id, closedY: 0, openY: dh - 0.25 };
      grp.position.y = gate?.state === 'open' ? grp.userData.openY : 0;
      this.gateMeshes.push(grp);
    }
    // Physical route badges above the door on each face that looks at a different room kind.
    const lintelY = dh + (H - dh) / 2 + 0.06;
    if (specialB) this.#sprite(a, this.roomKinds[b.kind].badgeArt, 0.72, 0.72, new THREE.Vector3(bp.x, lintelY, bp.z).addScaledVector(dv, -(wt / 2 + 0.03)), yaw, 'cutout', '#ffffff');
    if (specialA) this.#sprite(a, this.roomKinds[a.kind].badgeArt, 0.72, 0.72, new THREE.Vector3(bp.x, lintelY, bp.z).addScaledVector(dv, wt / 2 + 0.03), yaw + Math.PI, 'cutout', '#ffffff');
  }
}
