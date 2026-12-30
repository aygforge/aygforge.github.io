// Keşiş yengeci: bacaklar ters kinematikle yere basar, gözler hedefi izler, sırtındaki ev yüke göre yatar.
import { Kit, T, meshOf, mat, U } from './gfx.js';
import { SHELLS, ITEMS } from './data.js';
import { shellGeometry, makeItemMesh, PLATE_Z } from './items3d.js';

const lerp = (a, b, k) => a + (b - a) * k, damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-r * dt));
const PAL = {
  oyuncu: { a: '#e8452b', b: '#b92a1c', c: '#ffd9a8', d: '#ff8a4a', tip: '#3a1b18' },
  haydut: { a: '#3f8f86', b: '#235a5c', c: '#e3dcae', d: '#79c5a5', tip: '#16302f' },
  baron: { a: '#a8633a', b: '#5d3524', c: '#d9b98a', d: '#c98a4a', tip: '#1f1310' },
};
const geos = {};
function parts(p) {
  if (geos[p]) return geos[p]; const c = PAL[p], G = {}; let k;
  const skin = (x, y, z) => (y < -0.12 ? c.c : y > 0.3 ? c.a : Math.sin(x * 9 + z * 6) > 0.86 ? c.d : c.a), o = { q: 0.42 };
  k = new Kit(); k.loft([[-1.6, 0.02, 0.3, 0.35], [-1.1, 0.1, 0.55, 0.7], [-0.4, 0.13, 0.64, 0.84], [0.2, 0.08, 0.58, 0.8], [0.6, 0, 0.4, 0.62], [0.86, -0.07, 0.16, 0.34]], skin, { ...o, seg: 20 });
  for (const s of [1, -1]) { k.cone(0.09, 0.28, c.d, { p: [0.7, 0.2, 0.36 * s], r: [0, 0, -1], ...o }); k.taper([[0.72, -0.14, 0.18 * s], [0.98, -0.26, 0.14 * s], [0.96, -0.46, 0.06 * s]], 0.08, 0.04, c.d, { n: 6, ...o }); k.sph(0.07, c.d, { p: [-0.1, 0.66, 0.3 * s], ...o }); k.sph(0.05, c.d, { p: [-0.4, 0.7, 0.18 * s], ...o }); }
  k.sph(0.09, c.c, { p: [0.84, -0.24, 0], s: [0.7, 0.6, 1.6] }); G.body = k.build();
  k = new Kit(); k.sph(1, (x, y) => (y < 0 ? c.c : c.b), { s: [1, 0.52, 0.82], q: 0.5, seg: 18 }); G.saddle = k.build();
  k = new Kit(); for (const s of [1, -1]) k.taper([[0.8, 0.12, 0.14 * s], [1.5, 0.9, 0.35 * s], [2.4, 1.5, 0.6 * s], [3.1, 1.3, 0.9 * s]], 0.045, 0.01, c.d, { n: 20, seg: 5, w: x => Math.max(0, x - 0.8) * 1.2 }); G.ant = k.build();
  k = new Kit(); k.taper([[0, 0, 0], [0.12, 0.34, 0], [0.16, 0.66, 0]], 0.1, 0.075, c.a, o); G.stalk = k.build();
  k = new Kit(); k.sph(0.27, '#fdfbf2', { q: 0.08, seg: 18 }); G.eye = k.build(); k = new Kit(); k.sph(0.165, '#14161c', { p: [0.15, 0, 0], q: 0.04 }); k.sph(0.05, '#ffffff', { p: [0.275, 0.09, 0.06], e: 1.6 }); G.pupil = k.build();
  k = new Kit(); k.dome(0.295, c.a, { arc: 0.52, seg: 16, ...o }); G.lid = k.build();
  k = new Kit(); k.loft([[0, 0, 0.14, 0.14], [0.25, 0.04, 0.2, 0.2], [0.6, 0.02, 0.16, 0.16], [0.74, 0, 0.09, 0.09]], skin, o); G.arm = k.build();
  const claw = (s) => { k = new Kit(); k.loft([[0, 0, 0.12, 0.12], [0.18, 0.04, 0.34, 0.26], [0.55, 0.08, 0.48, 0.33], [0.9, 0.0, 0.32, 0.26], [1.02, -0.06, 0.2, 0.2]].map(v => [v[0] * s, v[1] * s, v[2] * s, v[3] * s]), skin, { ...o, seg: 16 }); k.taper([[0.85, -0.16, 0], [1.3, -0.24, 0], [1.62, -0.02, 0]].map(v => v.map(n => n * s)), 0.19 * s, 0.035, (x) => (x > 1.4 * s ? c.tip : c.d), { n: 10, ...o }); for (let i = 0; i < 3; i++) k.sph(0.05 * s, '#fff1d8', { p: [(1.05 + i * 0.15) * s, (-0.07 + i * 0.01) * s, 0] }); for (let i = 0; i < 4; i++) k.sph(0.06 * s, c.d, { p: [(0.3 + i * 0.16) * s, (0.38 + Math.sin(i) * 0.05) * s, 0.12 * s], ...o }); return k.build(); };
  G.claw = claw(1); k = new Kit(); k.taper([[0, 0, 0], [0.42, 0.26, 0], [0.86, 0.02, 0]], 0.19, 0.03, x => (x > 0.62 ? c.tip : c.d), { n: 10, ...o }); G.finger = k.build();
  k = new Kit(); k.taper([[0, 0, 0], [0.0, 0.5, 0.0], [0, 1, 0]], 0.15, 0.1, (x, y) => (y > 0.7 ? c.c : c.a), { n: 8, ...o }); k.sph(0.11, c.c, { p: [0, 1, 0], ...o }); G.fem = k.build();
  k = new Kit(); k.taper([[0, 0, 0], [0.05, 0.4, 0], [0, 1, 0]], 0.12, 0.02, (x, y) => (y > 0.8 ? c.tip : Math.floor(y * 6) % 2 ? c.d : c.a), { n: 12, ...o }); G.tib = k.build();
  return (geos[p] = G);
}
const UP = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3();

export class Crab {
  constructor(pal, ground, dir = 1) {
    this.dir = dir; this.ground = ground; this.G = parts(pal); this.root = new T.Group(); this.root.scale.x = dir; this.body = new T.Group(); this.root.add(this.body); this.mats = [];
    const add = (g, par, x = 0, y = 0, z = 0, o) => { const m = meshOf(g, o); m.position.set(x, y, z); par.add(m); this.mats.push(m.material); return m; }, G = this.G;
    this.head = new T.Group(); this.head.rotation.y = -0.5; this.head.scale.setScalar(1.14); this.body.add(this.head); add(G.body, this.head); this.ant = add(G.ant, this.head, 0, 0, 0, { wave: 1, shadow: false }); this.ant.material.userData.u.uWave.value.set(0.12, 1.6, 2.4, 0);
    this.saddle = add(G.saddle, this.body);
    this.eyes = [1, -1].map(s => { const st = new T.Group(); st.position.set(0.42, 0.3, 0.33 * s); this.head.add(st); add(G.stalk, st); const e = new T.Group(); e.position.set(0.17, 0.86, 0); st.add(e); add(G.eye, e); const pu = add(G.pupil, e), lid = add(G.lid, e); return { st, e, pu, lid, s }; });
    this.arms = [1, -1].map(s => { const sc = s > 0 ? 1.12 : 0.82, a = new T.Group(); a.position.set(0.42, -0.12, 0.62 * s); a.scale.setScalar(sc); this.head.add(a); add(G.arm, a); const c = new T.Group(); c.position.set(0.7, 0, 0); a.add(c); add(G.claw, c); const f = new T.Group(); f.position.set(0.86, 0.2, 0); c.add(f); add(G.finger, f); return { a, c, f, s, jab: 0, open: 0.3 }; });
    this.legs = [];
    for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const l = { s, i, hip: new T.Vector3(), foot: new T.Vector3(), from: new T.Vector3(), to: new T.Vector3(), t: 1, fem: add(G.fem, this.root), tib: add(G.tib, this.root) }; this.legs.push(l); }
    this.shellG = new T.Group(); this.body.add(this.shellG); this.slots = new Map(); this.x = 0; this.vx = 0; this.bob = 0; this.t = Math.random() * 9; this.lean = 0; this.leanV = 0; this.blink = 2; this.look = new T.Vector3(8, 2, 3); this.wide = 0; this.hurt = 0; this.duck = 0; this.duckT = 0; this.jump = 0; this.jumpV = 0; this.lv = 0;
  }
  setShell(id, sh = SHELLS[id], geo = shellGeometry(id)) {
    this.sh = sh; this.shId = id; if (this.shell) { this.shellG.remove(this.shell); this.shell.geometry = null; } this.shell = meshOf(geo); this.shellG.add(this.shell);
    const s = sh.sc, w = sh.W * s; this.shellG.scale.setScalar(s); this.shellG.position.set(-0.25, 0.95 * s + 0.35, 0); this.base = this.shellG.position.clone(); this.hx = w / 2 - 0.12; this.head.position.set(this.hx, 0.98, 0.1); this.saddle.position.set(-0.25, 1.02, 0); this.saddle.scale.set(w * 0.46, 1, 1.05); this.zp = PLATE_Z[id]; this.snap = 1; this.reset();
  }
  reset() { for (const l of this.legs) { this.rest(l, l.foot); l.to.copy(l.foot); l.t = 1; } }
  rest(l, o) { const x = this.x + this.dir * (this.hx - 0.75 - (l.i ? this.sh.W * this.sh.sc * 0.62 : 0) + (l.i ? -0.45 : 0.35)), z = l.s * (1.55 + l.i * 0.12); return o.set(x, this.ground(x, z), z); }
  /* sırttaki eşyaları koşudaki düzenle eşitle */
  setItems(list) {
    const seen = new Set();
    for (const it of list) { seen.add(it.uid); const key = `${it.id}${it.rar}${it.lvl}`; let s = this.slots.get(it.uid); if (s && s.key !== key) { this.shellG.remove(s.m); s = null; } if (!s) { s = { m: makeItemMesh(it), key, it, k: 0, pop: 0.6, off: 0 }; this.slots.set(it.uid, s); this.shellG.add(s.m); } s.it = it; const d = ITEMS[it.id]; s.tx = it.c + d.w / 2 - this.sh.W / 2; s.ty = it.r + d.h / 2; if (s.pop === 0.6) { s.m.position.set(s.tx, s.ty, this.zp + 0.7); } }
    for (const [u, s] of this.slots) if (!seen.has(u)) { this.shellG.remove(s.m); this.slots.delete(u); }
  }
  slotWorld(uid, o) { const s = this.slots.get(uid); return s ? s.m.getWorldPosition(o) : o.set(this.x, 2, 0); }
  punch(uid, k = 1) { const s = this.slots.get(uid); if (s) { s.pop = Math.min(1.4, s.pop + 0.8 * k); s.glow = 1; } }
  hop(v = 5) { if (this.jump <= 0.01) this.jumpV = v; }
  update(dt, t) {
    this.t += dt; const sp = Math.abs(this.vx), k = this.sh.W * this.sh.sc;
    this.x += this.vx * dt; const gy = this.ground(this.x, 0); this.jumpV -= 16 * dt; this.jump = Math.max(0, this.jump + this.jumpV * dt); if (this.jump === 0) this.jumpV = Math.max(0, this.jumpV);
    this.root.position.set(0, 0, 0); this.duckT = damp(this.duckT, this.duck, 9, dt);
    // yayla yatma: ağırlık merkezi
    this.leanV += ((this.lean * 0.17 - this.lv) * 60 - this.leanV * 7) * dt; this.lv += this.leanV * dt; this.hurt = Math.max(0, this.hurt - dt * 3.2);
    this.bob = damp(this.bob, sp > 0.2 ? 1 : 0, 6, dt); const by = Math.sin(this.t * 13) * 0.05 * this.bob + Math.sin(this.t * 1.9) * 0.025 - this.duckT * 0.72;
    this.body.position.set(this.x * this.dir, gy + by + this.jump, 0); this.body.rotation.z = -this.lv * 0.55 - this.hurt * Math.sin(this.t * 40) * 0.03 + Math.sin(this.t * 6.5) * 0.018 * this.bob; this.shellG.rotation.z = -this.lv * 0.5; this.shellG.position.y = this.base.y + Math.sin(this.t * 13 - 0.9) * 0.035 * this.bob; this.shellG.rotation.x = Math.sin(this.t * 6.5) * 0.02 * this.bob;
    this.head.position.x = this.hx - this.duckT * 0.9 - this.hurt * 0.12; this.head.position.y = 0.98 + Math.sin(this.t * 2.2) * 0.02;
    // gözler
    this.blink -= dt; const bl = this.blink < 0 ? (this.blink < -0.14 ? ((this.blink = 1.5 + Math.random() * 4), 0) : 1) : 0; this.wide = Math.max(0, this.wide - dt * 0.7);
    for (const e of this.eyes) { e.st.rotation.z = -0.12 + Math.sin(this.t * 1.3 + e.s) * 0.05 + this.duckT * 0.5; e.st.rotation.x = e.s * (0.16 + Math.sin(this.t * 1.1) * 0.03); e.e.getWorldPosition(v1); v2.copy(this.look).sub(v1); v2.x *= this.dir; const yaw = Math.atan2(-v2.z, v2.x) + 0.5, pit = Math.atan2(v2.y, Math.hypot(v2.x, v2.z)); e.pu.rotation.set(0, Math.max(-1.35, Math.min(0.9, yaw)), Math.max(-0.7, Math.min(0.9, pit)), 'YZX'); const w = 1 + Math.min(1, this.wide) * 0.3; e.e.scale.setScalar(w); e.pu.scale.setScalar(1 - Math.min(1, this.wide) * 0.15); e.lid.rotation.z = lerp(0.85, -0.5, Math.max(bl, this.hurt * 0.8, this.duckT)) + (this.angry || 0) * -0.55; }
    for (const a of this.arms) { a.jab = Math.max(0, a.jab - dt * 3.4); const j = Math.sin(Math.min(1, a.jab) * Math.PI), w = Math.sin(this.t * 1.7 + a.s * 1.4); a.a.rotation.set(0, -a.s * (0.32 - j * 0.3 + this.duckT * 0.9) , -0.12 + w * 0.06 + (this.cheer || 0) * (0.9 + Math.sin(this.t * 11 + a.s) * 0.25) + Math.sin(this.t * 13 + a.s) * 0.05 * this.bob, 'YXZ'); a.c.rotation.set(0, a.s * 0.42 - j * 0.2 * a.s, 0.32 + w * 0.09 - j * 0.25); a.a.position.x = 0.42 + j * 0.75; a.f.rotation.z = 0.12 + Math.max(0, Math.sin(this.t * 2.1 + a.s)) * 0.18 + j * 0.5 + (this.cheer || 0) * (0.3 + 0.3 * Math.sin(this.t * 16)); }
    // bacaklar
    const cs = Math.cos(this.body.rotation.z), sn = Math.sin(this.body.rotation.z);
    this.legs.forEach((l, n) => {
      this.rest(l, v1); v1.x += this.vx * 0.16; v1.y = this.ground(v1.x, v1.z); const o = this.legs[(n + 2) % 4], o2 = this.legs[n ^ 1];
      if (l.t >= 1 && (l.foot.distanceTo(v1) > 0.42 + 0.06 * n || Math.abs(l.foot.x - v1.x) > 1.6) && o.t >= 0.6 && o2.t >= 0.6 || l.foot.distanceTo(v1) > 2.5) { l.from.copy(l.foot); l.to.copy(v1); l.t = 0; }
      if (l.t < 1) { l.t = Math.min(1, l.t + dt * (6 + sp * 0.9)); const e = l.t * l.t * (3 - 2 * l.t); l.foot.lerpVectors(l.from, l.to, e); l.foot.y += Math.sin(e * Math.PI) * 0.42; }
      const hx = (this.hx - 0.55 - (l.i ? k * 0.55 : 0)) , hy = 0.92; v2.set((this.x * this.dir + hx * cs - hy * sn), this.body.position.y + hx * sn + hy * cs, l.s * 0.6);
      v3.set(l.foot.x * this.dir, l.foot.y + this.jump * 0.8, l.foot.z); const L1 = 1.02, L2 = 1.42; v4.copy(v3).sub(v2); let d = v4.length(); const dm = Math.min(d, L1 + L2 - 0.02); v4.divideScalar(d); const a = (L1 * L1 - L2 * L2 + dm * dm) / (2 * dm), h = Math.sqrt(Math.max(0.0001, L1 * L1 - a * a)); v5.set(0, 1, l.s * 0.35).addScaledVector(v4, -v4.dot(v5)).normalize(); v5.multiplyScalar(h).addScaledVector(v4, a).add(v2);
      this.seg(l.fem, v2, v5); this.seg(l.tib, v5, v3);
    });
    // eşyalar
    for (const s of this.slots.values()) { s.pop = Math.max(0, s.pop - dt * 5.5); s.k = Math.min(1, s.k + dt * 5); s.glow = Math.max(0, (s.glow || 0) - dt * 4); const m = s.m, p = Math.sin(Math.min(1, s.pop) * Math.PI) * 0.16; m.position.x = damp(m.position.x, s.tx, 16, dt); m.position.y = damp(m.position.y, s.ty, 16, dt); m.position.z = damp(m.position.z, this.zp + (s.lift || 0), 14, dt); m.scale.setScalar(1 + p); const u = m.userData.m.material.userData.u; m.userData.m.rotation.z = Math.sin(this.t * 30) * 0.05 * s.pop; if (s.it.id === 'dumen' || s.it.id === 'simit') m.userData.m.rotation.z += (s.spin = (s.spin || 0) + dt * s.glow * 9); u.uGlow.value = s.glow * 0.14 + (s.hi || 0); u.uIce.value = damp(u.uIce.value, s.off ? 0.75 : 0, 8, dt); }
  }
  seg(m, a, b) { m.position.copy(a); v4.copy(b).sub(a); const l = v4.length(); m.quaternion.setFromUnitVectors(UP, v4.divideScalar(l)); m.scale.set(1, l, 1); }
  flash(v) { for (const m of this.mats) m.userData.u.uFlash.value = v; if (this.shell) this.shell.material.userData.u.uFlash.value = v; }
  dispose() { this.root.parent?.remove(this.root); this.root.traverse(o => o.material?.dispose()); }
}
