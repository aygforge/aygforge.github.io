// Sahne donanımı: renderer, ortam haritası, uyarlamalı kalite.
import * as T from 'three';
export function createStage(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.12;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const st = { r, env: makeEnv(r), w: 1, h: 1, dpr: 1, q: 1, maxDpr: Math.min(2, window.devicePixelRatio || 1), ft: 16, slow: 0, fast: 0, auto: true };
  st.resize = () => { const w = window.innerWidth, h = window.innerHeight; st.w = w; st.h = h; st.dpr = Math.max(0.6, st.maxDpr * st.q); r.setPixelRatio(st.dpr); r.setSize(w, h, false); st.onResize && st.onResize(w, h); };
  // kare süresine göre çözünürlük ayarı
  st.tick = ms => {
    if (!st.auto || ms > 200) return; st.ft += (ms - st.ft) * 0.05;
    if (st.ft > 24) { st.slow++; st.fast = 0; } else if (st.ft < 17.5) { st.fast++; st.slow = 0; } else { st.slow = st.fast = 0; }
    if (st.slow > 70 && st.q > 0.5) { st.q = Math.max(0.5, st.q - 0.15); st.slow = 0; st.ft = 18; st.resize(); }
    if (st.slow > 160 && st.q <= 0.5 && r.shadowMap.enabled) { r.shadowMap.enabled = false; st.slow = 0; st.onShadowOff && st.onShadowOff(); }
  };
  return st;
}
function makeEnv(r) {
  const s = new T.Scene(); s.background = new T.Color('#3b4a4c');
  const add = (w, h, d, x, y, z, c, i) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); };
  add(20, 0.2, 20, 0, -6, 0, '#5a4636', 0.7); add(20, 0.2, 20, 0, 8, 0, '#7f98a0', 0.6);
  add(5, 0.1, 2, -4, 6, 2, '#fff2d6', 9); add(5, 0.1, 2, 4, 6, -1, '#dff4ff', 7); add(0.1, 5, 3, -9, 2, 2, '#ffd9a0', 4); add(0.1, 6, 4, 9, 2, 3, '#8fe0e6', 3); add(6, 3, 0.1, 0, 2, 9, '#fff', 1.6); add(8, 1, 0.1, 0, -2, 9, '#ff9c5a', 1.2); add(20, 8, 0.1, 0, 0, -9.5, '#2c3a3d', 0.8);
  const p = new T.PMREMGenerator(r), t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
}
