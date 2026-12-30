// Parçacıklar: kıvılcım (toplamalı çizgi), kırıntı (örneklenmiş kutu), duman (yumuşak sprite)
import * as T from 'three';
const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
export class FX {
  constructor(scene, o = {}) {
    this.floor = o.floor ?? -99; this.beltV = 0; this.g = o.g ?? 14;
    // kıvılcım
    const NS = this.NS = 420; this.s = { n: 0, p: new Float32Array(NS * 3), v: new Float32Array(NS * 3), c: new Float32Array(NS * 4), l: new Float32Array(NS), m: new Float32Array(NS), i: 0 };
    let g = quad(); const mk = (a, n) => { const b = new T.InstancedBufferAttribute(a, n); b.setUsage(T.DynamicDrawUsage); return b; };
    g.setAttribute('iP', this.s.ap = mk(this.s.p, 3)); g.setAttribute('iV', this.s.av = mk(this.s.v, 3)); g.setAttribute('iC', this.s.ac = mk(this.s.c, 4)); g.instanceCount = NS;
    this.sm = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec3 iP,iV;attribute vec4 iC;varying vec2 q;varying vec4 c;void main(){q=position.xy;c=iC;vec4 a=viewMatrix*vec4(iP,1.);vec3 v=(viewMatrix*vec4(iV,0.)).xyz;float L=length(v.xy);vec2 d=L>.01?v.xy/L:vec2(0.,1.);vec2 n=vec2(-d.y,d.x);float w=.022+.012*iC.a;a.xy+=n*q.x*w+d*q.y*(w+L*.016);gl_Position=projectionMatrix*a;if(iC.a<=0.)gl_Position=vec4(2.);}`, fragmentShader: `varying vec2 q;varying vec4 c;void main(){float k=smoothstep(1.,0.,abs(q.x))*smoothstep(1.,.2,abs(q.y));gl_FragColor=vec4(c.rgb*(1.+k*2.),k*min(1.,c.a*1.6));}` }));
    this.sm.frustumCulled = false; this.sm.renderOrder = 5; scene.add(this.sm);
    // duman
    const NP = this.NP = 110; this.d = { p: new Float32Array(NP * 4), c: new Float32Array(NP * 4), v: new Float32Array(NP * 3), l: new Float32Array(NP), m: new Float32Array(NP), gr: new Float32Array(NP), a: new Float32Array(NP), i: 0 };
    g = quad(); g.setAttribute('iP', this.d.ap = mk(this.d.p, 4)); g.setAttribute('iC', this.d.ac = mk(this.d.c, 4)); g.instanceCount = NP;
    this.dm = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: `attribute vec4 iP,iC;varying vec2 q;varying vec4 c;varying float r;void main(){q=position.xy;c=iC;r=iP.x*3.+iP.w;vec4 a=viewMatrix*vec4(iP.xyz,1.);a.xy+=q*iP.w;gl_Position=projectionMatrix*a;if(iC.a<=0.)gl_Position=vec4(2.);}`, fragmentShader: `varying vec2 q;varying vec4 c;varying float r;void main(){float a=atan(q.y,q.x);float R=length(q)*(1.+.12*sin(a*3.+r)+.08*sin(a*5.-r*2.));float k=smoothstep(1.,.15,R);gl_FragColor=vec4(c.rgb*(.86+.2*q.y),k*c.a);}` }));
    this.dm.frustumCulled = false; this.dm.renderOrder = 4; scene.add(this.dm);
    // kırıntı
    const NC = this.NC = o.chips ?? 460; this.k = { p: new Float32Array(NC * 3), v: new Float32Array(NC * 3), r: new Float32Array(NC * 3), w: new Float32Array(NC * 3), s: new Float32Array(NC * 3), l: new Float32Array(NC), g: new Uint8Array(NC), i: 0 };
    this.km = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.5, metalness: 0.25, flatShading: true }), NC); this.km.frustumCulled = false; this.km.instanceMatrix.setUsage(T.DynamicDrawUsage); this.km.setColorAt(0, new T.Color('#fff')); this.km.instanceColor.setUsage(T.DynamicDrawUsage); this.km.castShadow = false; scene.add(this.km);
    const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < NC; i++) this.km.setMatrixAt(i, z);
    this.zero = z; this._m = new T.Matrix4(); this._q = new T.Quaternion(); this._e = new T.Euler(); this._p = new T.Vector3(); this._s = new T.Vector3(); this._c = new T.Color(); this.alive = false;
  }
  spark(x, y, z, vx, vy, vz, col = [1, 0.7, 0.25], life = 0.5) { const s = this.s, i = s.i; s.i = (i + 1) % this.NS; s.p[i * 3] = x; s.p[i * 3 + 1] = y; s.p[i * 3 + 2] = z; s.v[i * 3] = vx; s.v[i * 3 + 1] = vy; s.v[i * 3 + 2] = vz; s.c[i * 4] = col[0]; s.c[i * 4 + 1] = col[1]; s.c[i * 4 + 2] = col[2]; s.l[i] = s.m[i] = life; s.c[i * 4 + 3] = 1; }
  sparks(x, y, z, n, sp = 6, col, life) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, e = Math.random() * 1.2 + 0.2, v = sp * (0.4 + Math.random() * 0.8); this.spark(x, y, z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v * 0.8 + 1.2, col, (life || 0.45) * (0.6 + Math.random() * 0.8)); } }
  puff(x, y, z, size, col, a = 0.4, life = 1, vy = 0.6, grow = 1.2, sp = 0.5) { const d = this.d, i = d.i; d.i = (i + 1) % this.NP; d.p[i * 4] = x; d.p[i * 4 + 1] = y; d.p[i * 4 + 2] = z; d.p[i * 4 + 3] = size; const c = this._c.set(col); d.c[i * 4] = c.r; d.c[i * 4 + 1] = c.g; d.c[i * 4 + 2] = c.b; c.convertLinearToSRGB(); d.c[i * 4] = c.r; d.c[i * 4 + 1] = c.g; d.c[i * 4 + 2] = c.b; d.a[i] = a; d.v[i * 3] = (Math.random() - 0.5) * sp; d.v[i * 3 + 1] = vy * (0.6 + Math.random() * 0.8); d.v[i * 3 + 2] = (Math.random() - 0.5) * sp; d.l[i] = d.m[i] = life; d.gr[i] = grow; }
  chip(x, y, z, vx, vy, vz, col, s = 0.08, life = 1.6, thin = 0.4) { const k = this.k, i = k.i; k.i = (i + 1) % this.NC; k.p[i * 3] = x; k.p[i * 3 + 1] = y; k.p[i * 3 + 2] = z; k.v[i * 3] = vx; k.v[i * 3 + 1] = vy; k.v[i * 3 + 2] = vz; for (let q = 0; q < 3; q++) { k.r[i * 3 + q] = Math.random() * 6; k.w[i * 3 + q] = (Math.random() - 0.5) * 22; } k.s[i * 3] = s * (0.7 + Math.random() * 0.9); k.s[i * 3 + 1] = s * thin; k.s[i * 3 + 2] = s * (0.5 + Math.random() * 0.7); k.l[i] = life; k.g[i] = 0; this.km.setColorAt(i, this._c.set(col)); this.km.instanceColor.needsUpdate = true; }
  burst(x, y, z, n, cols, sp = 4, s = 0.08, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.3 + Math.random()); this.chip(x + (Math.random() - 0.5) * 0.2, y, z, Math.cos(a) * v * 0.7, (o.up ?? 1) * v * (0.4 + Math.random() * 0.8), Math.sin(a) * v * 0.6 + (o.fz || 0), Array.isArray(cols) ? cols[(Math.random() * cols.length) | 0] : cols, s, o.life || 1.6, o.thin || 0.4); } }
  update(dt, ground) {
    const s = this.s, G = this.g;
    for (let i = 0; i < this.NS; i++) if (s.l[i] > 0) { s.l[i] -= dt; const j = i * 3; s.v[j + 1] -= G * dt; s.v[j] *= 0.985; s.v[j + 2] *= 0.985; s.p[j] += s.v[j] * dt; s.p[j + 1] += s.v[j + 1] * dt; s.p[j + 2] += s.v[j + 2] * dt; if (s.p[j + 1] < this.floor && s.v[j + 1] < 0) { s.p[j + 1] = this.floor; s.v[j + 1] *= -0.4; } const t = Math.max(0, s.l[i] / s.m[i]); s.c[i * 4 + 3] = s.l[i] > 0 ? t : 0; } 
    s.ap.needsUpdate = s.av.needsUpdate = s.ac.needsUpdate = true;
    const d = this.d; for (let i = 0; i < this.NP; i++) if (d.l[i] > 0) { d.l[i] -= dt; const t = Math.max(0, d.l[i] / d.m[i]), j = i * 4; for (let q = 0; q < 3; q++) d.p[j + q] += d.v[i * 3 + q] * dt; d.v[i * 3 + 1] *= 0.985; d.p[j + 3] += d.gr[i] * dt * t; d.c[j + 3] = d.l[i] > 0 ? d.a[i] * Math.min(1, t * 1.6) * Math.min(1, (1 - t) * 8 + 0.2) : 0; } d.ap.needsUpdate = d.ac.needsUpdate = true;
    const k = this.k; let ch = false;
    for (let i = 0; i < this.NC; i++) if (k.l[i] > 0) {
      ch = true; k.l[i] -= dt; const j = i * 3; if (k.l[i] <= 0) { this.km.setMatrixAt(i, this.zero); continue; }
      if (!k.g[i]) { k.v[j + 1] -= G * dt; for (let q = 0; q < 3; q++) { k.p[j + q] += k.v[j + q] * dt; k.r[j + q] += k.w[j + q] * dt; } const fy = ground ? ground(k.p[j], k.p[j + 2]) : this.floor; if (k.p[j + 1] < fy + 0.02 && k.v[j + 1] < 0) { k.p[j + 1] = fy + 0.02; if (k.v[j + 1] < -2) { k.v[j + 1] *= -0.32; k.v[j] *= 0.6; k.v[j + 2] *= 0.6; } else { k.g[i] = 1; k.v[j] = 0; k.v[j + 2] = this.beltV; } } }
      else k.p[j + 2] += this.beltV * dt;
      const f = Math.min(1, k.l[i] * 4); this._e.set(k.r[j], k.r[j + 1], k.r[j + 2]); this._q.setFromEuler(this._e); this._p.set(k.p[j], k.p[j + 1], k.p[j + 2]); this._s.set(k.s[j] * f, k.s[j + 1] * f, k.s[j + 2] * f); this.km.setMatrixAt(i, this._m.compose(this._p, this._q, this._s));
    }
    if (ch) this.km.instanceMatrix.needsUpdate = true;
  }
}
