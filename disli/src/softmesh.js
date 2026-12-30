// Yumuşak gövde hücrelerinin açık yüzlerini tek dinamik ağa döker.
import * as T from 'three';
import { FV, M, MAXN } from './soft.js';
const MF = 11000;
export class SoftMesh {
  constructor(soft, atlasCanvas, env, maxF = MF) {
    this.soft = soft; this.maxF = maxF;
    const g = this.g = new T.BufferGeometry(), nv = maxF * 4, dyn = a => { a.setUsage(T.DynamicDrawUsage); return a; };
    this.p = new Float32Array(nv * 3); this.nr = new Int8Array(nv * 4); this.uv = new Uint16Array(nv * 2); this.mt = new Uint8Array(nv * 4);
    g.setAttribute('position', dyn(new T.BufferAttribute(this.p, 3))); g.setAttribute('normal', dyn(new T.BufferAttribute(this.nr, 4, true))); g.setAttribute('uv', dyn(new T.BufferAttribute(this.uv, 2, true))); g.setAttribute('aMat', dyn(new T.BufferAttribute(this.mt, 4, true)));
    const ix = new Uint16Array(maxF * 6); for (let f = 0; f < maxF; f++) { const a = f * 4, b = f * 6; ix[b] = a; ix[b + 1] = a + 1; ix[b + 2] = a + 2; ix[b + 3] = a; ix[b + 4] = a + 2; ix[b + 5] = a + 3; }
    g.setIndex(new T.BufferAttribute(ix, 1)); g.setDrawRange(0, 0);
    const tex = this.tex = new T.CanvasTexture(atlasCanvas); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter;
    const m = this.mat = new T.MeshStandardMaterial({ map: tex, metalness: 1, roughness: 1, side: T.DoubleSide, envMap: env, envMapIntensity: 0.85 });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat; varying vec4 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aMat;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.x*.92;')
        .replace('#include <emissivemap_fragment>', 'float hh=vM.z; totalEmissiveRadiance+=mix(vec3(1.,.12,.0),vec3(1.,.72,.25),hh)*hh*hh*3.2; totalEmissiveRadiance+=diffuseColor.rgb*vM.w*1.2+vec3(.15,.9,1.)*vM.w*.0;');
    };
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    // yumuşak normal için düğüm başına bağlı liste
    this.head = new Int32Array(MAXN); this.next = new Int32Array(nv); this.fn = new Float32Array(maxF * 3); this.fc = new Int32Array(maxF); this.ff = new Uint8Array(maxF); this.fnode = new Int32Array(nv);
  }
  update(glow = 0) {
    const s = this.soft, { px, py, pz, cn, cb, cuv, cvis, cheat, cm, cst, clCnt, ccl } = s, { p, nr, uv, mt, head, next, fn, fnode } = this;
    let F = 0; head.fill(-1);
    for (let pass = 0; pass < 2; pass++) {
      const L = pass ? s.fC : s.aC, N = pass ? s.fCn : s.aCn;
      for (let q = 0; q < N; q++) {
        const c = L[q]; if (!cst[c]) continue; const b8 = c * 8, b6 = c * 6, h = cheat[c], mm = cm[c], hot = mm === M.METAL || mm === M.STEEL || mm === M.COPPER || mm === M.GOLD;
        for (let f = 0; f < 6; f++) {
          if (cb[b6 + f] >= 0) continue; if (F >= this.maxF) break;
          const a = cn[b8 + FV[f * 4]], b = cn[b8 + FV[f * 4 + 1]], d = cn[b8 + FV[f * 4 + 2]], e = cn[b8 + FV[f * 4 + 3]];
          const ux = px[d] - px[a], uy = py[d] - py[a], uz = pz[d] - pz[a], vx = px[e] - px[b], vy = py[e] - py[b], vz = pz[e] - pz[b];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9; nx /= l; ny /= l; nz /= l;
          fn[F * 3] = nx; fn[F * 3 + 1] = ny; fn[F * 3 + 2] = nz;
          const v0 = F * 4, big = pass === 0 && clCnt[ccl[c]] > 5; this.ff[F] = big ? 1 : 0;
          const vi = c * 12 + f * 2, me = cvis[vi], ro = cvis[vi + 1], ht = hot && h > 0 && !(cvis[vi] < 200 && mm !== M.COPPER) ? h * 255 : 0;
          for (let k = 0; k < 4; k++) {
            const n = k === 0 ? a : k === 1 ? b : k === 2 ? d : e, v = v0 + k;
            p[v * 3] = px[n]; p[v * 3 + 1] = py[n]; p[v * 3 + 2] = pz[n]; fnode[v] = n; if (big) { next[v] = head[n]; head[n] = v; }
            uv[v * 2] = cuv[c * 48 + f * 8 + k * 2] * 65535; uv[v * 2 + 1] = cuv[c * 48 + f * 8 + k * 2 + 1] * 65535;
            mt[v * 4] = me; mt[v * 4 + 1] = ro; mt[v * 4 + 2] = ht; mt[v * 4 + 3] = glow;
          }
          F++;
        }
      }
    }
    for (let f = 0; f < F; f++) {
      const X = fn[f * 3], Y = fn[f * 3 + 1], Z = fn[f * 3 + 2], big = this.ff[f];
      for (let k = 0; k < 4; k++) {
        const v = f * 4 + k; let x = X, y = Y, z = Z;
        if (big) { x = y = z = 0; for (let w = head[fnode[v]]; w >= 0; w = next[w]) { const g = (w >> 2) * 3, d = fn[g] * X + fn[g + 1] * Y + fn[g + 2] * Z; if (d > 0.72) { x += fn[g]; y += fn[g + 1]; z += fn[g + 2]; } } const l = Math.sqrt(x * x + y * y + z * z) + 1e-9; x /= l; y /= l; z /= l; }
        nr[v * 4] = x * 127; nr[v * 4 + 1] = y * 127; nr[v * 4 + 2] = z * 127;
      }
    }
    const at = this.g.attributes; for (const [k, n] of [['position', 12], ['normal', 16], ['uv', 8], ['aMat', 16]]) { const a = at[k]; a.clearUpdateRanges(); a.addUpdateRange(0, F * n); a.needsUpdate = F > 0; }
    this.g.setDrawRange(0, F * 6); this.faces = F;
  }
}
