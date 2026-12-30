// Çizim altyapısı: parça parça model kuran Kit, su altı malzemesi, bloom'lu son geçiş.
import * as T from '../vendor/three.min.js';
export { T };

const X = new T.Vector3(), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), NM = new T.Matrix3(), COL = new T.Color();
let seed = 1; export const reseed = n => { seed = n; }; export const rr = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const u = (seed & 0xffffff) / 0xffffff; return b === undefined ? u * a : a + u * (b - a); };
const cache = new Map(); const geo = (key, f) => { let g = cache.get(key); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); cache.set(key, g); } return g; };

/* Kesitleri x boyunca birleştirir: balık, kıskaç, gövde… [x, y, ry, rz, (z)] */
export function loft(sec, seg = 14) {
  const P = [], I = [], n = sec.length;
  for (const [x, y, ry, rz, z = 0] of sec) for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; P.push(x, y + Math.cos(a) * ry, z + Math.sin(a) * rz); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; I.push(a, b, c, b, d, c); }
  const c0 = P.length / 3; P.push(sec[0][0], sec[0][1], sec[0][4] || 0); const c1 = c0 + 1; P.push(sec[n - 1][0], sec[n - 1][1], sec[n - 1][4] || 0);
  for (let j = 0; j < seg; j++) { I.push(c0, (j + 1) % seg, j); I.push(c1, (n - 1) * seg + j, (n - 1) * seg + (j + 1) % seg); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed();
}

export class Kit {
  constructor() { this.P = []; this.N = []; this.C = []; this.A = []; this.base = new T.Matrix4(); this.st = []; }
  push(o) { this.st.push(this.base.clone()); this.base.multiply(this.mtx(o)); return this; }
  pop() { this.base = this.st.pop(); return this; }
  mtx(o) {
    const s = o.s === undefined ? 1 : o.s, r = o.r || [0, 0, 0];
    E.set(r[0], r[1], r[2]); Q.setFromEuler(E); if (o.ax === 'x') Q.multiply(new T.Quaternion().setFromAxisAngle(X.set(0, 0, 1), -Math.PI / 2)); else if (o.ax === 'z') Q.multiply(new T.Quaternion().setFromAxisAngle(X.set(1, 0, 0), Math.PI / 2));
    return new T.Matrix4().compose(new T.Vector3(...(o.p || [0, 0, 0])), Q.clone(), typeof s === 'number' ? S.set(s, s, s) : S.set(...s));
  }
  add(g, col, o = {}) {
    if (g.index) g = g.toNonIndexed(); if (o.flat) { g = g.clone(); g.computeVertexNormals(); }
    M4.multiplyMatrices(this.base, this.mtx(o)); NM.getNormalMatrix(M4);
    const p = g.attributes.position, n = g.attributes.normal, j = o.j ?? 0.05, v = new T.Vector3(), fn = typeof col === 'function', flip = M4.determinant() < 0;
    const { q = 0.75, m = 0, e = 0, w = 0 } = o; if (!fn) COL.set(col);
    for (let i = 0; i < p.count; i += 3) {
      const L = 1 + (rr() - 0.5) * 2 * j;
      for (let z = 0; z < 3; z++) {
        const t = i + (flip ? 2 - z : z); v.fromBufferAttribute(p, t); if (fn) COL.set(col(v.x, v.y, v.z)); const wv = typeof w === 'function' ? w(v.x, v.y, v.z) : w;
        v.applyMatrix4(M4); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, t).applyMatrix3(NM).normalize(); this.N.push(v.x, v.y, v.z);
        this.C.push(COL.r * L, COL.g * L, COL.b * L); this.A.push(q, m, e, wv);
      }
    }
    return this;
  }
  box(w, h, d, col, o = {}) { const b = Math.min(w, h, d) * (o.b ?? 0.18); return this.add(geo(`b${w},${h},${d},${b}`, () => bevelBox(w, h, d, b)), col, o); }
  cyl(a, b, h, col, o = {}) { const s = o.seg || 16; return this.add(geo(`c${a},${b},${h},${s},${o.open || 0}`, () => new T.CylinderGeometry(a, b, h, s, 1, !!o.open)), col, o); }
  cone(r, h, col, o = {}) { const s = o.seg || 12; return this.add(geo(`k${r},${h},${s}`, () => new T.ConeGeometry(r, h, s)), col, o); }
  sph(r, col, o = {}) { const s = o.seg || 14; return this.add(geo(`s${r},${s}`, () => new T.SphereGeometry(r, s, Math.ceil(s * 0.7))), col, o); }
  dome(r, col, o = {}) { const s = o.seg || 16, a = o.arc || 0.5; return this.add(geo(`d${r},${s},${a}`, () => new T.SphereGeometry(r, s, Math.ceil(s * 0.5), 0, 6.2832, 0, Math.PI * a)), col, o); }
  tor(r, t, col, o = {}) { const s = o.seg || 18, a = o.arc || 6.2832; return this.add(geo(`t${r},${t},${s},${a}`, () => new T.TorusGeometry(r, t, o.ts || 8, s, a)), col, o); }
  ico(r, col, o = {}) { return this.add(geo(`i${r},${o.det || 0}`, () => new T.IcosahedronGeometry(r, o.det || 0)), col, { flat: true, ...o }); }
  lathe(pts, col, o = {}) { return this.add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), o.seg || 18).toNonIndexed(), col, o); }
  loft(sec, col, o = {}) { return this.add(loft(sec, o.seg), col, o); }
  tube(pts, r, col, o = {}) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))); return this.add(new T.TubeGeometry(c, o.n || 16, r, o.seg || 7).toNonIndexed(), col, o); }
  // Uca doğru incelen tüp
  taper(pts, r0, r1, col, o = {}) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = o.n || 14, sg = o.seg || 7, g = new T.TubeGeometry(c, n, 1, sg), p = g.attributes.position, a = new T.Vector3(), b = new T.Vector3(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, a); const k = r0 + (r1 - r0) * i / n; for (let j = 0; j <= sg; j++) { const z = i * (sg + 1) + j; b.fromBufferAttribute(p, z).sub(a).multiplyScalar(k).add(a); p.setXYZ(z, b.x, b.y, b.z); } } g.computeVertexNormals(); return this.add(g.toNonIndexed(), col, o); }
  plate(pts, d, col, o = {}) { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); return this.add(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), col, { flat: true, ...o }); }
  rope(a, b, n, r, col, o = {}) { for (let i = 0; i < n; i++) this.tor(r, o.t || 0.03, col, { r: [0, Math.PI / 2, 0], seg: 10, ts: 5, ...o, p: [a[0] + (b[0] - a[0]) * i / Math.max(1, n - 1), a[1] + (b[1] - a[1]) * i / Math.max(1, n - 1), a[2]] }); return this; }
  // Zemine yakın kısımları koyultarak sahte gölge
  shade(axis, lo, hi, k = 0.5) { for (let i = 0; i < this.P.length; i += 3) { const t = Math.max(0, Math.min(1, (this.P[i + axis] - lo) / (hi - lo))), f = k + (1 - k) * t; this.C[i] *= f; this.C[i + 1] *= f; this.C[i + 2] *= f; } return this; }
  build() { const g = new T.BufferGeometry(), a = (n, d, s) => g.setAttribute(n, new T.Float32BufferAttribute(d, s)); a('position', this.P, 3); a('normal', this.N, 3); a('color', this.C, 3); a('aMat', this.A, 4); g.computeBoundingSphere(); return g; }
}
function bevelBox(w, h, d, b) {
  const g = new T.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, v = new T.Vector3(), hw = [w / 2, h / 2, d / 2];
  const snap = (x, H) => Math.abs(Math.abs(x) - H) < 1e-5 ? x : Math.sign(x) * (H - b);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.set(snap(v.x, hw[0]), snap(v.y, hw[1]), snap(v.z, hw[2])); const c = new T.Vector3(...['x', 'y', 'z'].map((k, j) => Math.max(-(hw[j] - b), Math.min(hw[j] - b, v[k])))); const off = v.clone().sub(c); if (off.length() > b) v.copy(c).add(off.setLength(b)); p.setXYZ(i, v.x, v.y, v.z); }
  const u = g.toNonIndexed(); u.computeVertexNormals(); return u;
}

/* ---------- su ---------- */
export const U = {
  uTime: { value: 0 }, uSurf: { value: new T.Color() }, uMid: { value: new T.Color() }, uDeep: { value: new T.Color() }, uSun: { value: new T.Vector3(-0.25, 0.9, -0.36).normalize() },
  uSunI: { value: 1 }, uFogD: { value: 0.02 }, uFogS: { value: 13 }, uCaus: { value: 1 }, uRim: { value: 0.5 }, uLamp: { value: new T.Vector4(0, 2, 2, 0) },
};
export const WATER = /* glsl */`
uniform float uTime,uSunI,uFogD,uFogS,uCaus,uRim;uniform vec3 uSurf,uMid,uDeep,uSun;uniform vec4 uLamp;
vec3 water(vec3 d){float h=d.y;vec3 c=mix(uMid,uSurf,smoothstep(.02,.6,h));c=mix(c,uDeep,smoothstep(.06,-.3,h));float s=max(0.,dot(d,uSun));return c+uSurf*(pow(s,5.)*.22+pow(s,60.)*.7)*uSunI;}
float fogAmt(float d){return 1.-exp(-pow(max(0.,d-uFogS)*uFogD,1.35));}
float caustic(vec3 w){vec2 p=mod(w.xz*.62+w.y*.21,6.2832)-250.;vec2 i=p;float c=1.;for(int n=0;n<3;n++){float t=uTime*.55*(1.-3.5/float(n+1));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005)));}c/=3.;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.),0.,1.6);}
`;
export function mat(o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: o.double ? T.DoubleSide : T.FrontSide, transparent: !!o.alpha, opacity: o.alpha || 1, depthWrite: !o.alpha });
  const wave = o.wave || 0, sand = o.sand || 0;
  m.userData.u = { uFlash: { value: 0 }, uTint: { value: new T.Color('#fff') }, uGlow: { value: 0 }, uWave: { value: new T.Vector4(0.12, 2, 7, 0) }, uIce: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aMat;varying vec4 vMat;varying vec3 vW,vWN;uniform float uTime;uniform vec4 uWave;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vMat=aMat;${wave === 1 ? 'transformed.z+=sin(uTime*uWave.z-position.x*uWave.y+uWave.w)*uWave.x*aMat.w;' : ''}${wave === 2 ? 'vec3 wo=(modelMatrix*vec4(position,1.)).xyz;transformed.x+=(sin(uTime*.8+wo.x*.35+wo.y*.4)+.4*sin(uTime*1.7+wo.z))*aMat.w;transformed.z+=cos(uTime*.7+wo.x*.5+wo.y*.3)*.6*aMat.w;' : ''}${wave === 3 ? 'float pl=sin(uTime*uWave.z+uWave.w);transformed.xz*=1.+pl*uWave.x*(1.-aMat.w);transformed.y*=1.-pl*uWave.x*.8*(1.-aMat.w);transformed.x+=sin(uTime*2.+position.y*2.4+uWave.w+position.z*3.)*.16*aMat.w;transformed.z+=cos(uTime*1.7+position.y*2.+position.x*3.)*.12*aMat.w;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
vec4 wp4=vec4(transformed,1.);vec3 on=objectNormal;
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;on=mat3(instanceMatrix)*on;
#endif
vW=(modelMatrix*wp4).xyz;vWN=normalize(mat3(modelMatrix)*on);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vMat;varying vec3 vW,vWN;uniform float uFlash,uGlow,uIce;uniform vec3 uTint;
${WATER}
float h21(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;')
      .replace('#include <color_fragment>', `#include <color_fragment>
${sand ? 'float wv=vn(vW.xz*.35)*3.+vn(vW.xz*1.3)*.7;float rp=sin(vW.x*3.4+vW.z*1.1+wv*2.2);diffuseColor.rgb*=.93+.09*rp+.16*(vn(vW.xz*7.)-.5)+.22*(vn(vW.xz*.22)-.5);' : ''}`)
      .replace('#include <normal_fragment_maps>', sand ? 'float rs=cos(vW.x*3.4+vW.z*1.1+wv*2.2)*.2;normal=normalize(normal+(viewMatrix*vec4(-rs,0.,-rs*.35,0.)).xyz);' : '')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*vMat.z+uTint*uGlow;')
      .replace('#include <opaque_fragment>', `
float up=clamp(vWN.y*.75+.25,0.,1.);outgoingLight+=diffuseColor.rgb*mix(uSurf,vec3(1.,.96,.8),.5)*caustic(vW)*uCaus*1.7*up*(1.-vMat.y*.6);
float rim=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),3.);outgoingLight+=uSurf*rim*uRim*(.35+.65*clamp(vWN.y+.4,0.,1.))*${sand ? '.0' : '1.'};
outgoingLight=mix(outgoingLight,vec3(1.6,1.5,1.35),uFlash);outgoingLight=mix(outgoingLight,vec3(.75,1.25,1.5)*(.3+dot(outgoingLight,vec3(.33))),uIce);
#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', 'vec3 fv=vW-cameraPosition;float fd=length(fv);gl_FragColor.rgb=mix(gl_FragColor.rgb,water(fv/fd),fogAmt(fd));');
  };
  m.customProgramCacheKey = () => `k${wave}${sand}${o.alpha ? 1 : 0}`;
  return m;
}
export const cloneMat = m => { const c = mat(m.userData.o); return c; };
export function meshOf(kit, o = {}) { const m = new T.Mesh(kit.isBufferGeometry ? kit : kit.build(), mat(o)); m.castShadow = o.shadow !== false; m.receiveShadow = true; return m; }

/* ---------- çizici ---------- */
const FS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Gfx {
  constructor(canvas, q) {
    this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); this.r.shadowMap.enabled = q > 0; this.r.shadowMap.type = T.PCFShadowMap; this.r.autoClear = false;
    this.q = q; this.scale = 1; this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(32, 1, 0.5, 260);
    const ft = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
    this.main = new T.WebGLRenderTarget(4, 4, { ...ft, depthBuffer: true, samples: q > 1 ? 4 : q > 0 ? 2 : 0 }); this.b = [0, 1, 2, 3].map(() => new T.WebGLRenderTarget(4, 4, ft));
    this.qs = new T.Scene(); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs.add(this.quad);
    const sm = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: 'varying vec2 vUv;' + f, depthTest: false, depthWrite: false });
    this.mBright = sm({ t: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)c+=min(texture2D(t,vUv+vec2(i,j)*px).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.05,2.3,l),1.);}');
    this.mBlur = sm({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}');
    this.mFinal = sm({ t: { value: null }, a: { value: null }, b: { value: null }, uTime: U.uTime, uExp: { value: 1 }, uDist: { value: 1 }, uVig: { value: 0.35 }, uPulse: { value: 0 }, uAsp: { value: 1 } }, `uniform sampler2D t,a,b;uniform float uTime,uExp,uDist,uVig,uPulse,uAsp;
vec3 tm(vec3 x){x*=uExp;return clamp((x*(2.35*x+.06))/(x*(2.2*x+.62)+.13),0.,1.);}
void main(){vec2 u=vUv;u+=vec2(sin(u.y*9.+uTime*.9),cos(u.x*8.+uTime*.75))*.0011*uDist;vec3 c=texture2D(t,u).rgb+texture2D(a,u).rgb*.75+texture2D(b,u).rgb*.6;c=tm(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.24);c=mix(c,c*c*(3.-2.*c),.42);
vec2 q=(vUv-.5);float v=dot(q,q);c*=1.-uVig*smoothstep(.12,.62,v);c=mix(c,vec3(.75,.05,.03),uPulse*smoothstep(.1,.5,v));c=mix(c*12.92,1.055*pow(max(c,vec3(1e-4)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+uTime,vec2(12.9,78.2)))*43758.5)-.5)*.012;gl_FragColor=vec4(c,1.);}`);
    this.env();
  }
  env() {
    const p = new T.PMREMGenerator(this.r), s = new T.Scene(), g = new T.SphereGeometry(10, 32, 20), c = [], v = g.attributes.position, a = new T.Color('#e9fbf4'), b = new T.Color('#7d9a92'), d = new T.Color('#6e5232'), o = new T.Color();
    for (let i = 0; i < v.count; i++) { const h = v.getY(i) / 10; o.copy(b).lerp(h > 0 ? a : d, Math.pow(Math.abs(h), 0.7)); if (h > 0.72) o.multiplyScalar(4.5); c.push(o.r, o.g, o.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const lamp = new T.Mesh(new T.PlaneGeometry(5, 3), new T.MeshBasicMaterial({ color: new T.Color(7, 6.6, 5.6), side: T.DoubleSide })); lamp.position.set(-4, 5, 6); lamp.lookAt(0, 0, 0); s.add(lamp);
    this.scene.environment = p.fromScene(s, 0.03).texture;
  }
  size(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; const pr = dpr * this.scale; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * pr)), H = Math.max(2, Math.floor(h * pr)); this.main.setSize(W, H); this.b[0].setSize(W >> 2, H >> 2); this.b[1].setSize(W >> 2, H >> 2); this.b[2].setSize(W >> 4 || 1, H >> 4 || 1); this.b[3].setSize(W >> 4 || 1, H >> 4 || 1); this.cam.aspect = w / h; this.mFinal.uniforms.uAsp.value = w / h; }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  render() {
    const r = this.r, b = this.b; r.setRenderTarget(this.main); r.clear(); r.render(this.scene, this.cam);
    const br = this.mBright.uniforms, bl = this.mBlur.uniforms, f = this.mFinal.uniforms, W = this.main.width, H = this.main.height;
    br.t.value = this.main.texture; br.px.value.set(1 / W, 1 / H); this.pass(this.mBright, b[0]);
    const blur = (s, t, k) => { bl.t.value = s.texture; bl.d.value.set(k / s.width, 0); this.pass(this.mBlur, t); bl.t.value = t.texture; bl.d.value.set(0, k / t.height); this.pass(this.mBlur, s); };
    blur(b[0], b[1], 1); bl.t.value = b[0].texture; bl.d.value.set(1 / b[0].width, 0); this.pass(this.mBlur, b[2]); blur(b[2], b[3], 1); blur(b[2], b[3], 1.6);
    f.t.value = this.main.texture; f.a.value = b[0].texture; f.b.value = b[2].texture; this.pass(this.mFinal, null);
  }
  /* Modelden simge üretir */
  icon(obj, w, h, px = 128, pad = 1.16) {
    if (!this.iR) { this.iR = new T.WebGLRenderTarget(px * 2, px * 2, { samples: 4 }); this.iS = new T.Scene(); this.iS.environment = this.scene.environment; this.iS.environmentIntensity = 0.7; const l = new T.DirectionalLight('#fff4dc', 2.5); l.position.set(-3, 5, 6); const l2 = new T.DirectionalLight('#7fd8e8', 1.2); l2.position.set(5, -1, 2); this.iS.add(l, l2, new T.HemisphereLight('#dff6f2', '#6b5a44', 0.9)); this.iC = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 60); this.iBuf = new Uint8Array(px * px * 16); this.i2 = document.createElement('canvas'); this.i2.width = this.i2.height = px * 2; }
    const P = px * 2; if (this.iR.width !== P) { this.iR.setSize(P, P); this.iBuf = new Uint8Array(P * P * 4); this.i2.width = this.i2.height = P; }
    const k = Math.max(w, h) / 2 * pad, c = this.iC; c.left = c.bottom = -k; c.right = c.top = k; c.updateProjectionMatrix(); c.position.set(-k * 1.6, k * 1.5, 14); c.lookAt(0, 0, 0.3);
    const sv = { f: U.uFogD.value, c: U.uCaus.value, r: U.uRim.value, s: U.uSurf.value.clone() }; U.uFogD.value = 0; U.uCaus.value = 0; U.uRim.value = 0.55; U.uSurf.value.set('#d8fff6'); const pc = new T.Color(); this.r.getClearColor(pc); const pa = this.r.getClearAlpha();
    const par = obj.parent; this.iS.add(obj); this.r.setClearColor(0, 0); this.r.setRenderTarget(this.iR); this.r.clear(); this.r.render(this.iS, c); this.r.readRenderTargetPixels(this.iR, 0, 0, P, P, this.iBuf); this.r.setRenderTarget(null); this.iS.remove(obj); if (par) par.add(obj); this.r.setClearColor(pc, pa);
    U.uFogD.value = sv.f; U.uCaus.value = sv.c; U.uRim.value = sv.r; U.uSurf.value.copy(sv.s);
    const x = this.i2.getContext('2d'), im = x.createImageData(P, P), B = this.iBuf, D = im.data, lut = this.lut || (this.lut = Uint8Array.from({ length: 256 }, (_, i) => { const t = i / 255; return Math.min(255, Math.round((t <= 0.0031 ? t * 12.92 : 1.055 * t ** (1 / 2.4) - 0.055) * 255)); }));
    for (let y = 0; y < P; y++) for (let i = 0; i < P; i++) { const s = ((P - 1 - y) * P + i) * 4, d = (y * P + i) * 4, a = B[s + 3]; if (a) { D[d] = lut[B[s]]; D[d + 1] = lut[B[s + 1]]; D[d + 2] = lut[B[s + 2]]; D[d + 3] = a; } }
    x.putImageData(im, 0, 0); const o = document.createElement('canvas'); o.width = o.height = px; const y = o.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(this.i2, 0, 0, px, px); return o;
  }
}
