// Küçük geometri mutfağı: köşe renkli parçaları tek ağda birleştirir.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const C = new T.Color();
// mr: [metalness, roughness]
export const FIN = { paint: [0.1, 0.42], metal: [0.9, 0.38], chrome: [1, 0.14], plastic: [0, 0.35], matte: [0, 0.85], glow: [0, 1], wood: [0, 0.7], rubber: [0, 0.8], glass: [0.3, 0.08], gold: [1, 0.22], copper: [1, 0.3] };
export function P(g, col, fin = 'paint', m) {
  if (g.index) g = g.toNonIndexed(); else g = g.clone();
  if (m) g.applyMatrix4(m);
  const n = g.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 3), f = FIN[fin]; C.set(col);
  for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; b[i * 3] = f[0]; b[i * 3 + 1] = f[1]; b[i * 3 + 2] = fin === 'glow' ? 1 : 0; }
  g.setAttribute('color', new T.BufferAttribute(a, 3)); g.setAttribute('aFin', new T.BufferAttribute(b, 3)); if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); g.morphAttributes = {};
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'aFin'].includes(k)) g.deleteAttribute(k);
  return g;
}
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...s));
export const box = (w, h, d, x, y, z, col, fin, r = [0, 0, 0]) => P(new T.BoxGeometry(w, h, d), col, fin, mtx(x, y, z, ...r));
export const rbox = (w, h, d, x, y, z, col, fin, r = [0, 0, 0], rad) => P(new RoundedBoxGeometry(w, h, d, 2, rad ?? Math.min(w, h, d) * 0.18), col, fin, mtx(x, y, z, ...r));
export const cyl = (r0, r1, h, x, y, z, col, fin, r = [0, 0, 0], seg = 16) => P(new T.CylinderGeometry(r0, r1, h, seg), col, fin, mtx(x, y, z, ...r));
export const tor = (R, r, x, y, z, col, fin, rot = [0, 0, 0], a = 8, b = 20, arc) => P(new T.TorusGeometry(R, r, a, b, arc), col, fin, mtx(x, y, z, ...rot));
export const sph = (r, x, y, z, col, fin, s = 1, a = 14, b = 10) => P(new T.SphereGeometry(r, a, b), col, fin, mtx(x, y, z, 0, 0, 0, s));
export const cone = (r, h, x, y, z, col, fin, rot = [0, 0, 0], seg = 12) => P(new T.ConeGeometry(r, h, seg), col, fin, mtx(x, y, z, ...rot));
export function gear(R, h, n, x, y, z, col, fin, rot = [0, 0, 0], hole = 0.3, tooth = 0.2) {
  const s = new T.Shape(); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, d = 6.2832 / n; const pts = [[1, 0], [1, 0.3], [1 - tooth, 0.45], [1 - tooth, 0.85]]; pts.forEach(([r, u], k) => { const q = a + u * d, X = Math.cos(q) * r * R, Y = Math.sin(q) * r * R; i || k ? s.lineTo(X, Y) : s.moveTo(X, Y); }); }
  if (hole) { const c = new T.Path(); c.absarc(0, 0, R * hole, 0, 6.2832, true); s.holes.push(c); }
  const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: R * 0.03, bevelThickness: R * 0.03, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -h / 2); return P(g, col, fin, mtx(x, y, z, ...rot));
}
export const extr = (pts, d, x, y, z, col, fin, rot = [0, 0, 0], bev = 0.02) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 }); g.translate(0, 0, -d / 2); return P(g, col, fin, mtx(x, y, z, ...rot)); };
export const merge = a => { const g = mergeGeometries(a.flat(9)); g.computeBoundingSphere(); return g; };
export const xf = (gs, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const m = mtx(x, y, z, rx, ry, rz, s); return [gs].flat(9).map(g => g.clone().applyMatrix4(m)); };

// aFin özniteliğini okuyan standart malzeme
export function finMat(o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, ...o });
  m.onBeforeCompile = s => {
    if (o.uniforms) Object.assign(s.uniforms, o.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFin; varying vec3 vFin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFin=aFin;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFin;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFin.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFin.x;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vFin.z*1.6;');
  };
  return m;
}
