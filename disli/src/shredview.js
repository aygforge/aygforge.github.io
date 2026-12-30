// Atölye sahnesi: çift milli parçalayıcı, bant, tartı kutusu, kamera ve his.
import * as T from 'three';
import { Soft, HW, A, RT, RG, RB, K, BANDS, BW, BELTY, SCANZ, TAU, discPhase, M, MAT } from './soft.js';
import { SoftMesh } from './softmesh.js';
import { FX } from './fx.js';
import { box, rbox, cyl, tor, sph, gear, merge, finMat, P, extr } from './geo.js';
import { eul } from './builder.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const PAL = { teal: '#0f8f8c', tealD: '#0a5c5e', red: '#e0402f', yellow: '#ffbe2e', cream: '#fff1d2', ink: '#1f1b24', steel: '#9aa3ab' };
export const MKCOL = ['#e0402f', '#ff8a1f', '#ffc62e', '#2bb6ff', '#b45cff', '#ffd76a'];

function discShape(K) {
  const s = new T.Shape(), pitch = TAU / K; let first = true;
  const pt = (r, a) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; first ? (s.moveTo(x, y), first = false) : s.lineTo(x, y); };
  for (let n = 0; n < K; n++) { const a0 = n * pitch; for (let i = 0; i <= 9; i++) { const u = i / 9; pt(RG + (RT - RG) * Math.pow(u, 1.25), a0 + u * pitch * 0.985 + (i === 9 ? 0.07 : 0)); } pt(RG + (RT - RG) * 0.45, a0 + pitch * 0.93); pt(RG * 1.0, a0 + pitch * 0.94); }
  return s;
}
function rollGeometry(side, tipCol) {
  const geos = [], base = new T.ExtrudeGeometry(discShape(K), { depth: BW * 0.8, bevelEnabled: true, bevelSize: 0.018, bevelThickness: BW * 0.07, bevelSegments: 1, curveSegments: 4 });
  base.translate(0, 0, -BW * 0.4);
  for (let b = side > 0 ? 0 : 1; b < BANDS; b += 2) {
    const g = base.clone(), p = g.attributes.position, x0 = -HW + (b + 0.5) * BW, ph = discPhase(b);
    // yerel (a=mz, b=y, c=x)
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), y = p.getY(i), c = p.getZ(i), ca = Math.cos(ph), sa = Math.sin(ph), mz = a * ca - y * sa, yy = a * sa + y * ca; p.setXYZ(i, x0 + c * 1, yy, side * mz); }
    let q = g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g;
    // (a,b,c)->(c,b,±a): side>0 için yönelim ters döner
    if (side > 0) flip(q);
    q.computeVertexNormals(); const col = P(q, '#ffffff', 'metal'); tint(col, tipCol); geos.push(col);
  }
  geos.push(cyl(RB, RB, HW * 2, 0, 0, 0, '#4d535b', 'metal', [0, 0, Math.PI / 2], 14));
  for (let b = 0; b <= BANDS; b++) geos.push(cyl(RB + 0.025, RB + 0.025, 0.03, -HW + b * BW, 0, 0, '#2c3036', 'metal', [0, 0, Math.PI / 2], 14));
  geos.push(cyl(0.2, 0.2, HW * 2 + 0.9, 0, 0, 0, '#c9d0d6', 'chrome', [0, 0, Math.PI / 2], 12));
  return merge(geos);
}
function flip(g) { for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let q = 0; q < n; q++) { const t = a.array[(i + 1) * n + q]; a.array[(i + 1) * n + q] = a.array[(i + 2) * n + q]; a.array[(i + 2) * n + q] = t; } } }
function tint(g, tip) { const p = g.attributes.position, c = g.attributes.color, f = g.attributes.aFin, lo = new T.Color('#454a52'), mid = new T.Color(tip), hi = new T.Color('#eef3f7'), o = new T.Color(); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getY(i), p.getZ(i)), t = clamp((r - RG) / (RT - RG), 0, 1); if (t < 0.12) o.copy(lo); else if (t < 0.62) o.lerpColors(lo, mid, clamp((t - 0.12) / 0.15, 0, 1)); else o.lerpColors(mid, hi, clamp((t - 0.62) / 0.14, 0, 1)); c.setXYZ(i, o.r, o.g, o.b); f.setXYZ(i, t > 0.12 && t < 0.66 ? 0.35 : 0.95, t > 0.66 ? 0.26 : 0.42, 0); } }

export class ShredView {
  constructor(stage, atlas, hooks) {
    this.st = stage; this.hooks = hooks; const s = this.scene = new T.Scene(); s.background = new T.Color('#0d3c40'); s.fog = new T.Fog('#0d3c40', 24, 44); s.environment = stage.env; s.environmentIntensity = 0.55;
    this.cam = new T.PerspectiveCamera(34, 1, 1, 80); this.soft = new Soft(); this.sm = new SoftMesh(this.soft, atlas.c, stage.env); s.add(this.sm.mesh);
    const key = this.key = new T.DirectionalLight('#fff0d8', 2.9); key.position.set(-4.5, 9, 6.5); key.target.position.set(0, 0, 1); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -6, near: 1, far: 24 }); key.shadow.bias = -0.0012; key.shadow.normalBias = 0.03; s.add(key, key.target);
    s.add(new T.HemisphereLight('#bfe9ea', '#5b3a22', 0.9)); const rim = new T.DirectionalLight('#7fe6ff', 1.1); rim.position.set(6, 5, -6); s.add(rim);
    this.fire = new T.PointLight('#ff8a2a', 0, 7, 1.6); this.fire.position.set(0, 0.5, 0.6); s.add(this.fire);
    this.mat = finMat({ envMap: stage.env, envMapIntensity: 0.9 }); this.fx = new FX(s, { floor: BELTY });
    this.buildMachine(1); this.buildRoom();
    this.t = 0; this.shake = 0; this.shx = 0; this.slow = 0; this.slowK = 1; this.hit = 0; this.zoom = 0; this.acc = 0; this.stall = 0; this.rev = 0; this.turbo = false; this.idle = 0; this.drag = null; this.objs = new Map(); this.objN = 0;
    this.stats = { rpm: 3.0, power: 1, torque: 1, press: 11, lk: 170 }; this.cy = 0;
  }
  buildMachine(mk) {
    const s = this.scene; if (this.mach) { s.remove(this.mach); this.mach.traverse(o => o.geometry && o.geometry.dispose()); } const G = this.mach = new T.Group(); s.add(G); const col = MKCOL[(mk - 1) % MKCOL.length], m = this.mat;
    const add = (g, o = {}) => { const x = new T.Mesh(g, o.mat || m); x.castShadow = o.cast !== false; x.receiveShadow = true; (o.to || G).add(x); return x; };
    this.rf = add(rollGeometry(1, col)); this.rf.position.set(0, 0, A); this.rb = add(rollGeometry(-1, col)); this.rb.position.set(0, 0, -A);
    const g = [], X = HW + 0.02, body = PAL.teal, bd = PAL.tealD;
    for (const q of [-1, 1]) {
      // yan yanak
      g.push(rbox(0.34, 2.5, 3.5, q * (X + 0.17), -0.15, 0, body, 'paint', [0, 0, 0], 0.07));
      g.push(rbox(0.2, 0.34, 3.7, q * (X + 0.17), 1.14, 0, PAL.yellow, 'paint', [0, 0, 0], 0.05));
      for (const z of [A, -A]) { g.push(cyl(0.46, 0.46, 0.14, q * (X + 0.38), 0, z, '#2b2f36', 'metal', [0, 0, Math.PI / 2], 20)); g.push(cyl(0.3, 0.3, 0.2, q * (X + 0.4), 0, z, PAL.yellow, 'paint', [0, 0, Math.PI / 2], 8)); }
      // eğimli hazne kanadı
      g.push(rbox(0.12, 1.75, 3.7, q * (X + 0.40), 2.02, 0, col, 'paint', [0, 0, -q * 0.38], 0.04));
      g.push(rbox(0.2, 0.16, 3.9, q * (X + 0.75), 2.86, 0, PAL.cream, 'paint', [0, 0, -q * 0.38], 0.05));
      g.push(rbox(0.3, 1.5, 0.3, q * (X + 0.17), -2.0, 1.4, bd, 'paint', [0, 0, 0], 0.04), rbox(0.3, 1.5, 0.3, q * (X + 0.17), -2.0, -1.4, bd, 'paint', [0, 0, 0], 0.04));
      for (let i = 0; i < 4; i++) g.push(cyl(0.055, 0.055, 0.06, q * (X + 0.355), -0.95 + (i % 2) * 1.75, i < 2 ? 1.5 : -1.5, '#e8e2d2', 'metal', [0, 0, Math.PI / 2], 6), cyl(0.06, 0.06, 0.05, q * (X + 0.17), 0.86, 1.76, '#e8e2d2', 'metal', [Math.PI / 2, 0, 0], 6));
    }
    // arka hazne plakası + ön dudak
    g.push(rbox(4.7, 0.9, 0.14, 0, 0.72, -(A + RT + 0.12), bd, 'paint', [0, 0, 0], 0.03));
    g.push(rbox(4.1, 0.14, 0.3, 0, -0.98, A + RT + 0.06, PAL.yellow, 'paint', [0.2, 0, 0], 0.03));
    // gösterge kutuları
    add(merge(g));
    const board = new T.Mesh(new T.PlaneGeometry(5.5, 2.3), new T.MeshStandardMaterial({ map: signTexture(col), roughness: 0.55, metalness: 0.05, envMap: this.st.env, envMapIntensity: 0.5 })); board.position.set(0, 2.08, -(A + RT + 0.52)); board.rotation.x = -0.34; board.receiveShadow = true; G.add(board); this.board = board;
    // bant
    const bt = this.beltTex = beltTexture(); const bm = new T.Mesh(new T.PlaneGeometry(3.86, 9.5, 1, 1), new T.MeshStandardMaterial({ map: bt, roughness: 0.85, metalness: 0 })); bm.rotation.x = -Math.PI / 2; bm.position.set(0, BELTY - 0.01, 2.7); bm.receiveShadow = true; G.add(bm);
    const r = []; for (const q of [-1, 1]) { r.push(rbox(0.2, 0.42, 9.4, q * 2.06, BELTY + 0.02, 3.2, bd, 'paint', [0, 0, 0], 0.05), rbox(0.1, 0.1, 9.4, q * 2.06, BELTY + 0.27, 3.2, PAL.yellow, 'paint', [0, 0, 0], 0.03)); for (let i = 0; i < 7; i++) r.push(cyl(0.05, 0.05, 0.05, q * 2.17, BELTY + 0.02, 0.6 + i * 0.9, '#cfd6da', 'metal', [0, 0, Math.PI / 2], 6)); }
    add(merge(r));
    // tartı kapısı
    const t = []; for (const q of [-1, 1]) t.push(rbox(0.36, 1.55, 0.7, q * 2.12, BELTY + 0.6, SCANZ, col, 'paint', [0, 0, 0], 0.07)); t.push(rbox(4.6, 0.5, 0.8, 0, BELTY + 1.45, SCANZ, col, 'paint', [0, 0, 0], 0.09), rbox(4.3, 0.1, 0.9, 0, BELTY + 1.73, SCANZ, PAL.cream, 'paint', [0, 0, 0], 0.04)); for (let i = 0; i < 9; i++) t.push(box(0.43, 0.72, 0.03, -1.76 + i * 0.44, BELTY + 0.88, SCANZ - 0.1, i % 2 ? '#26232b' : '#322e38', 'rubber'));
    add(merge(t)); const gs = new T.Mesh(new T.PlaneGeometry(4.3, 0.86), new T.MeshStandardMaterial({ map: gateTexture(), roughness: 0.6, envMap: this.st.env, envMapIntensity: 0.4 })); gs.rotation.x = -Math.PI / 2; gs.position.set(0, BELTY + 1.785, SCANZ); gs.receiveShadow = true; G.add(gs); this.scan = new T.Mesh(new T.BoxGeometry(3.8, 0.05, 0.05), new T.MeshBasicMaterial({ color: '#7dffcf' })); this.scan.position.set(0, BELTY + 1.16, SCANZ - 0.42); G.add(this.scan);
    // nazar boncuğu
    const nz = this.nazar = new T.Group(); nz.position.set(-1.92, 3.12, -(A + RT + 0.42)); G.add(nz); add(merge([cyl(0.012, 0.012, 0.5, 0, -0.25, 0, '#d8c9a0', 'matte', [0, 0, 0], 5), cyl(0.27, 0.27, 0.08, 0, -0.75, 0, '#1546c8', 'glass', [Math.PI / 2, 0, 0], 24), cyl(0.185, 0.185, 0.1, 0, -0.75, 0, '#ffffff', 'glass', [Math.PI / 2, 0, 0], 24), cyl(0.12, 0.12, 0.12, 0, -0.75, 0, '#45b6f2', 'glass', [Math.PI / 2, 0, 0], 20), cyl(0.055, 0.055, 0.14, 0, -0.75, 0, '#0a0c18', 'glass', [Math.PI / 2, 0, 0], 16)]), { to: nz });
    this.mk = mk;
  }
  buildRoom() {
    const s = this.scene, bg = new T.Mesh(new T.PlaneGeometry(40, 30), new T.MeshBasicMaterial({ map: roomTexture(), fog: false, toneMapped: false })); bg.position.set(0, -1, -13); bg.rotation.x = -0.35; s.add(bg);
    const fl = new T.Mesh(new T.PlaneGeometry(40, 30), new T.MeshStandardMaterial({ color: '#2f5a58', roughness: 0.95 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, BELTY - 0.75, 2); fl.receiveShadow = true; s.add(fl);
    const g = []; const cols = ['#b85a32', '#c8a05a', '#7e8a92', '#d8d2c0', '#31777a', '#8c3f2c']; for (let i = 0; i < 90; i++) { const sd = i % 2 ? 1 : -1, r = Math.random(); const x = sd * (2.9 + r * 4), z = -2 + Math.random() * 9, y = BELTY - 0.7 + (1 - Math.abs(Math.abs(x) - 4.5) / 3) * Math.random() * 1.0; g.push(box(0.2 + Math.random() * 0.7, 0.08 + Math.random() * 0.25, 0.2 + Math.random() * 0.6, x, y, z, cols[(Math.random() * 6) | 0], i % 3 ? 'paint' : 'metal', [Math.random() * 3, Math.random() * 3, Math.random() * 3])); }
    const m = new T.Mesh(merge(g), this.mat); m.receiveShadow = true; s.add(m);
  }
  resize(w, h, padT = 0.1, padB = 0.22) {
    const c = this.cam; c.aspect = w / h; const vis = 1 - padT - padB, tan = Math.tan(c.fov * Math.PI / 360);
    const dW = 2.62 / (tan * c.aspect), dH = 4.35 / (tan * vis); this.dist = Math.max(dW, dH) + 1.2; const el = 0.66; this.el = el; this.look = new T.Vector3(0, 0.12, 0.9); this.scene.fog.near = this.dist + 9; this.scene.fog.far = this.dist + 30;
    c.setViewOffset(w, h, 0, (padB - padT) * h * 0.5, w, h); c.updateProjectionMatrix(); this.placeCam();
  }
  placeCam() { const d = this.dist * (1 - this.zoom * 0.1), el = this.el + Math.sin(this.t * 0.35) * 0.008, yaw = Math.sin(this.t * 0.23) * 0.02 + this.shx * 0.02; this.cam.position.set(this.look.x + Math.sin(yaw) * d * Math.cos(el), this.look.y + Math.sin(el) * d, this.look.z + Math.cos(yaw) * Math.cos(el) * d); this.cam.lookAt(this.look); if (this.shake > 0.001) { const k = this.shake; this.cam.position.x += (Math.random() - 0.5) * k; this.cam.position.y += (Math.random() - 0.5) * k; this.cam.rotation.z += (Math.random() - 0.5) * k * 0.05; } }

  spawn(def, proto, x = 0, z = 0, y = 3.9) {
    const id = ++this.objN, r = def.rot || [0, 0, 0], j = def.jit ?? 0.35, R = eul(r[0] + (Math.random() - 0.5) * j, r[1] + (Math.random() - 0.5) * j * 2, r[2] + (Math.random() - 0.5) * j);
    if (!this.soft.spawn(proto, x, y + proto.size[1] * 0.35, z, R, id, -4, def.hard || 1)) return 0;
    this.objs.set(id, { def, left: proto.cells, total: proto.cells, bit: 0, t: 0, gate: 0, got: 0 }); return id;
  }
  // --- dokunma
  ray(cx, cy) { const n = new T.Vector2(cx / this.st.w * 2 - 1, -(cy / this.st.h) * 2 + 1), r = this._rc || (this._rc = new T.Raycaster()); r.setFromCamera(n, this.cam); return r.ray; }
  pointerDown(cx, cy) { const r = this.ray(cx, cy), h = this.soft.pick(r.origin, r.direction, 0.75); if (!h) return false; const g = this.soft.startGrab(h.n); const nrm = new T.Vector3(); this.cam.getWorldDirection(nrm); this.drag = { pl: new T.Plane().setFromNormalAndCoplanarPoint(nrm, new T.Vector3(g.x, g.y, g.z)), tx: g.x, ty: g.y, tz: g.z }; return true; }
  grabObj(id) { const s = this.soft; let b = -1, bd = 1e9, cx = 0, cy = 0, cz = 0, n = 0; s.buildLists(); for (let q = 0; q < s.aNn; q++) { const i = s.aN[q]; if (s.nob[i] !== id) continue; cx += s.px[i]; cy += s.py[i]; cz += s.pz[i]; n++; } if (!n) return; cx /= n; cy /= n; cz /= n; for (let q = 0; q < s.aNn; q++) { const i = s.aN[q]; if (s.nob[i] !== id) continue; const d = Math.hypot(s.px[i] - cx, s.py[i] - cy, s.pz[i] - cz); if (d < bd) { bd = d; b = i; } } const g = s.startGrab(b, 1.6), nrm = new T.Vector3(); this.cam.getWorldDirection(nrm); this.drag = { pl: new T.Plane().setFromNormalAndCoplanarPoint(nrm, new T.Vector3(g.x, g.y, g.z)), tx: g.x, ty: g.y, tz: g.z }; }
  pointerMove(cx, cy) { if (!this.drag) return; const r = this.ray(cx, cy), p = r.intersectPlane(this.drag.pl, new T.Vector3()); if (p) { this.drag.tx = clamp(p.x, -2.2, 2.2); this.drag.ty = clamp(p.y, 0.2, 5); this.drag.tz = clamp(p.z, -1.4, 1.6); } }
  pointerUp() { this.drag = null; this.soft.grab = null; }
  toScreen(x, y, z) { const v = (this._v || (this._v = new T.Vector3())).set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.st.w, (1 - v.y) / 2 * this.st.h]; }

  update(real) {
    const s = this.soft, S = this.stats; let k = 1; if (this.slow > 0) { this.slow -= real; k = 0.28; } this.slowK += (k - this.slowK) * Math.min(1, real * 9); const dt = Math.min(0.034, real) * this.slowK; this.t += real;
    if (this.drag && s.grab) { const g = s.grab, d = this.drag, q = Math.min(1, real * 16); g.x += (d.tx - g.x) * q; g.y += (d.ty - g.y) * q; g.z += (d.tz - g.z) * q; }
    // motor
    const tgt = S.rpm * (this.turbo ? 1.75 : 1); this.stallT = this.stallT || 0;
    if (this.rev > 0) { this.rev -= dt; s.omega += (-tgt * 0.55 - s.omega) * Math.min(1, dt * 9); if (this.rev <= 0) this.stall = 0; }
    else { const L = this.loadS || 0, lf = clamp(L / (S.lk * S.torque * (this.turbo ? 1.7 : 1)), 0, 0.93), w = tgt * (1 - lf); s.omega += (w - s.omega) * Math.min(1, dt * (w < s.omega ? 7 : 3.2)); if (s.omega < tgt * 0.24 && s.simCells > 0 && this.contactT > 0.15) this.stall += dt; else this.stall = Math.max(0, this.stall - dt * 0.6); if (this.stall > 0.7) { this.rev = 0.42; this.hooks.jam && this.hooks.jam(); this.shake = Math.max(this.shake, 0.12); } }
    s.power = S.power * (0.35 + 0.65 * Math.abs(s.omega) / S.rpm); s.press = S.press + Math.min(26, this.idle * 7);
    // sabit adım
    this.acc += dt; let n = 0; const H = 1 / 60; const step = Math.min(H, Math.max(H * 0.25, dt)); const ev = this.ev || (this.ev = []); ev.length = 0;
    while (this.acc >= step * 0.999 && n < 3) { s.frame(step, 6); this.acc -= step; n++; for (const e of s.events) ev.push(e); } if (n === 3) this.acc = 0;
    if (n) { this.loadS = (this.loadS || 0) + ((s.load || 0) - (this.loadS || 0)) * 0.2; this.contactT = s.contact > 3 ? (this.contactT || 0) + dt : 0; }
    let bites = 0; for (const e of ev) if (e.t === 'bite' || e.t === 'tear' || e.t === 'pass') bites++;
    this.idle = s.contact > 2 && !bites ? this.idle + dt : Math.max(0, this.idle - dt * 3);
    this.hooks.events && this.hooks.events(ev, dt, this);
    this.fx.beltV = s.beltV; this.fx.update(dt, (x, z) => s.ground(x, z));
    this.rf.rotation.x = -s.ang; this.rb.rotation.x = s.ang; this.beltTex.offset.y = (this.beltTex.offset.y - 0 + s.beltV * dt / 9.5 * this.beltTex.repeat.y) % 1;
    this.sm.update(); this.shake = Math.max(0, this.shake - real * (0.35 + this.shake * 6)); this.zoom += (this.zoomT || 0) * 0 + ((this.zoomTo || 0) - this.zoom) * Math.min(1, real * 3); this.fire.intensity = Math.max(0, this.fire.intensity - real * 60);
    this.nazar.rotation.z = Math.sin(this.t * 1.7) * 0.05 + (Math.random() - 0.5) * this.shake * 0.8; this.nazar.rotation.x = Math.sin(this.t * 1.1) * 0.04;
    this.placeCam();
  }
  render() { this.st.r.render(this.scene, this.cam); }
}

function cnv(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; }
function beltTexture() { return cnv(256, 128, (g, w, h) => { g.fillStyle = '#2b2a30'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.12)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); } g.strokeStyle = '#403e47'; g.lineWidth = 9; for (let x = 0; x < 2; x++) for (let k = -1; k < 3; k++) { const y = k * 64; g.beginPath(); g.moveTo(0, y + 40); g.lineTo(w / 2, y); g.lineTo(w, y + 40); g.stroke(); } g.fillStyle = '#ffbe2e'; g.globalAlpha = 0.75; g.fillRect(6, 0, 7, h); g.fillRect(w - 13, 0, 7, h); }, [1, 5]); }
// Türk kamyon süslemesi: çiçek, yıldız, şerit
export function signTexture(col) {
  return cnv(1024, 428, (g, w, h) => {
    g.fillStyle = PAL.red; g.fillRect(0, 0, w, h); g.fillStyle = '#c22f22'; for (let i = 0; i < 40; i++) { g.save(); g.translate(w / 2, h * 1.15); g.rotate(-Math.PI / 2 + (i - 20) * 0.157); g.beginPath(); g.moveTo(0, -20); g.lineTo(900, -36); g.lineTo(900, 36); g.lineTo(0, 20); g.fill(); g.restore(); }
    const band = (y, hh) => { g.fillStyle = PAL.yellow; g.fillRect(0, y, w, hh); g.fillStyle = PAL.teal; for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(i * 42, y + hh); g.lineTo(i * 42 + 21, y + 4); g.lineTo(i * 42 + 42, y + hh); g.fill(); } g.fillStyle = PAL.cream; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(i * 42 + 21, y + hh * 0.72, 5, 0, 7); g.fill(); } }; band(0, 40); band(h - 40, 40);
    const flower = (x, y, r, c1, c2) => { for (let k = 0; k < 8; k++) { g.save(); g.translate(x, y); g.rotate(k * Math.PI / 4); g.fillStyle = k % 2 ? c1 : c2; g.beginPath(); g.ellipse(r * 0.62, 0, r * 0.42, r * 0.22, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = PAL.cream; g.beginPath(); g.arc(x, y, r * 0.26, 0, 7); g.fill(); g.fillStyle = PAL.ink; g.beginPath(); g.arc(x, y, r * 0.12, 0, 7); g.fill(); };
    const leaf = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#2fb39a'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.5, -s * 0.4, s, 0); g.quadraticCurveTo(s * 0.5, s * 0.4, 0, 0); g.fill(); g.restore(); };
    for (const q of [0, 1]) { const X = q ? w - 130 : 130, f = q ? -1 : 1; for (let k = 0; k < 6; k++) leaf(X, h / 2, k * 1.047 + 0.3, 104); flower(X, h / 2, 74, '#fff1d2', '#ffbe2e'); flower(X + f * 96, h / 2 - 92, 28, '#8fe0dc', '#fff1d2'); flower(X + f * 96, h / 2 + 92, 28, '#ffbe2e', '#fff1d2'); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 210px "Disli Tabela", sans-serif'; g.lineJoin = 'round'; g.save(); g.translate(w / 2, h / 2 - 6); g.fillStyle = '#7a1710'; for (let i = 12; i > 0; i--) g.fillText('DİŞLİ', i, i); g.strokeStyle = PAL.ink; g.lineWidth = 16; g.strokeText('DİŞLİ', 0, 0); const gr = g.createLinearGradient(0, -90, 0, 90); gr.addColorStop(0, '#fff6dc'); gr.addColorStop(0.5, '#ffd76a'); gr.addColorStop(0.52, '#ffb21e'); gr.addColorStop(1, '#ff8f1c'); g.fillStyle = gr; g.fillText('DİŞLİ', 0, 0); g.restore();
    g.font = '400 30px "Disli Tabela", sans-serif'; g.fillStyle = PAL.cream; g.fillText('HATALIYSAM PARÇALA', w / 2, h - 64);
    for (const x of [22, w - 22]) for (const y of [62, h - 62]) { g.fillStyle = '#e8e2d2'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = '#8a8474'; g.fillRect(x - 7, y - 1.5, 14, 3); }
  });
}
function gateTexture() { return cnv(1024, 205, (g, w, h) => { g.fillStyle = PAL.cream; g.fillRect(0, 0, w, h); g.fillStyle = PAL.teal; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = PAL.yellow; for (let i = 0; i < 24; i++) { const x = 14 + i * (w - 28) / 24, s = (w - 28) / 24; g.beginPath(); g.moveTo(x, 14); g.lineTo(x + s / 2, 40); g.lineTo(x + s, 14); g.moveTo(x, h - 14); g.lineTo(x + s / 2, h - 40); g.lineTo(x + s, h - 14); g.fill(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 60px "Disli Tabela"'; g.lineJoin = 'round'; g.strokeStyle = PAL.ink; g.lineWidth = 15; g.strokeText('HOR GÖRME HURDAYI', w / 2, h / 2 + 4); g.fillStyle = PAL.cream; g.fillText('HOR GÖRME HURDAYI', w / 2, h / 2 + 4); for (const x of [170, w - 170]) { for (let k = 0; k < 8; k++) { g.save(); g.translate(x, h / 2); g.rotate(k * Math.PI / 4); g.fillStyle = k % 2 ? PAL.red : PAL.cream; g.beginPath(); g.ellipse(27, 0, 19, 10, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = PAL.yellow; g.beginPath(); g.arc(x, h / 2, 13, 0, 7); g.fill(); } }); }
function roomTexture() { return cnv(1024, 768, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c3a40'); gr.addColorStop(0.45, '#17666a'); gr.addColorStop(0.75, '#2f8f86'); gr.addColorStop(1, '#1d5a58'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { const x = 40 + i * 150; const l = g.createLinearGradient(0, 80, 0, 330); l.addColorStop(0, 'rgba(255,226,160,.95)'); l.addColorStop(1, 'rgba(255,170,96,.75)'); g.fillStyle = l; g.fillRect(x, 90, 100, 190); g.fillStyle = '#0d4348'; for (let k = 1; k < 3; k++) g.fillRect(x + k * 33 - 2, 90, 5, 190); for (let k = 1; k < 4; k++) g.fillRect(x, 90 + k * 47, 100, 4); } g.fillStyle = 'rgba(8,40,46,.75)'; for (let i = 0; i < 26; i++) { const x = i * 42 + Math.random() * 30, a = 40 + Math.random() * 130; g.save(); g.translate(x, 560); g.rotate((Math.random() - 0.5) * 0.7); g.fillRect(-30, -a, 40 + Math.random() * 50, a + 90); g.restore(); } g.fillRect(0, 540, w, 250); g.fillStyle = 'rgba(255,214,140,.06)'; for (let i = 0; i < 7; i++) { const x = 40 + i * 150; g.beginPath(); g.moveTo(x, 90); g.lineTo(x + 100, 90); g.lineTo(x + 330, h); g.lineTo(x + 130, h); g.fill(); } }); }
