// İLMEK / fx.js: ipler, ilmek kırıntıları, ışınlar, sayılar
const C = Object.fromEntries(Object.entries(RGB).map(([k, v]) => [k, v.map(x => x / 255)])); const cHex = h => hex(h).map(x => x / 255);
const Fx = (() => {
  const NN = 14, NS = 260, cx = new Float32Array(NN), cy = new Float32Array(NN), X = new Float32Array(NS * NN), Y = new Float32Array(NS * NN), st = Array.from({ length: NS }, () => ({ on: 0 })); let sp = 0;
  const parts = [], floats = [], decals = [], prims = [], gather = []; let shake = 0, kick = [0, 0], flash = 0, hitstop = 0, onIp = () => {};
  let q = 1; const setQ = v => { q = v; };
  // x,y ilmek koordinatı; hedef aygıt pikseli
  function strand(x, y, c, o = {}) {
    let s = null, i = 0; for (let k = 0; k < NS; k++) { const j = (sp + k) % NS; if (!st[j].on) { s = st[j]; i = j; sp = j + 1; break; } } if (!s) { if (o.ip) onIp(o.ip); return; } const S = GL.S, a = o.a ?? Math.random() * 6.283, v = (o.v ?? 160) * S * (0.5 + Math.random() * 0.7);
    s.on = 1; s.x = x * S; s.y = y * S; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.c = c; s.t = 0; s.dl = o.dl ?? 0.16 + Math.random() * 0.22; s.ip = o.ip || 0; s.to = o.to || null; s.w = (o.w ?? 0.42) * S; s.seg = (o.seg ?? 1.35) * S * (0.8 + Math.random() * 0.5); s.life = o.life ?? 1.1; s.ph = Math.random() * 9; s.arr = 0; for (let j = 0; j < NN; j++) { const b = Math.random() * 6.28; X[i * NN + j] = s.x + Math.cos(b) * S * 1.5; Y[i * NN + j] = s.y + Math.sin(b) * S * 1.5; }
  }
  function part(x, y, c, o = {}) { if (parts.length > 520 * q + 60) return; const a = o.a ?? Math.random() * 6.283, v = (o.v ?? 45) * (0.4 + Math.random() * 0.8); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: o.z || 0, vz: o.vz ?? 0, t: 0, T: (o.T ?? 0.5) * (0.6 + Math.random() * 0.7), c, s: o.s || 1, em: o.em || 0, dr: o.dr ?? 3 }); }
  const burst = (x, y, c, n, o) => { n = Math.ceil(n * (q ? 1 : 0.5)); for (let i = 0; i < n; i++) part(x, y, Array.isArray(c[0]) ? c[i % c.length] : c, o); };
  function text(s, x, y, c, k = 1, o = {}) { if (floats.length > 46 && k < 1.3) return; floats.push({ s: String(s), x, y, c, k, t: 0, T: o.T ?? 0.75, vx: (Math.random() - 0.5) * 14, vy: o.vy ?? -26 }); }
  const decal = (x, y, c) => { decals.push({ x, y, c, r: Math.floor(Math.random() * 4), f: Math.random() < 0.5 }); if (decals.length > 230) decals.splice(0, 30); };
  const prim = o => { o.t = 0; if (prims.length < 240) prims.push(o); };
  const hit = (a, kx = 0, ky = 0) => { shake = Math.min(1, shake + a); kick[0] += kx; kick[1] += ky; };
  function update(dt, tgt) {
    const S = GL.S; shake = Math.max(0, shake - dt * 2.6); kick[0] *= Math.exp(-14 * dt); kick[1] *= Math.exp(-14 * dt); flash = Math.max(0, flash - dt * 2.4);
    for (let i = 0; i < NS; i++) { const s = st[i]; if (!s.on) continue; s.t += dt; const b = i * NN; if (s.arr) { s.arr += dt; const g = tgt(s.to); s.x = g[0]; s.y = g[1]; if (s.arr > 0.13) { s.on = 0; continue; } }
      else if (s.t < s.dl || !s.to) { const f = Math.exp(-(s.to ? 4 : 3) * dt); s.vx *= f; s.vy = s.vy * f + (s.to ? 0 : 60 * S * dt); if (!s.to && s.t > s.life) { s.on = 0; continue; } }
      else { const g = tgt(s.to), dx = g[0] - s.x, dy = g[1] - s.y, L = Math.hypot(dx, dy) || 1, v = Math.min(620, 200 + (s.t - s.dl) * 900) * S, k = 1 - Math.exp(-(5 + (s.t - s.dl) * 9) * dt), w = Math.sin(s.t * 13 + s.ph) * 0.35; s.vx += ((dx / L - dy / L * w) * v - s.vx) * k; s.vy += ((dy / L + dx / L * w) * v - s.vy) * k; if (L < Math.max(9 * S, v * dt * 1.2)) { s.arr = 0.001; if (s.ip) onIp(s.ip, s.to); } }
      if (!s.arr) { s.x += s.vx * dt; s.y += s.vy * dt; } X[b] = s.x; Y[b] = s.y; const seg = s.arr ? s.seg * Math.max(0, 1 - s.arr / 0.12) : s.seg; for (let j = 1; j < NN; j++) { const px = X[b + j - 1], py = Y[b + j - 1]; let dx = X[b + j] - px, dy = Y[b + j] - py; const L = Math.hypot(dx, dy); if (L > seg) { X[b + j] = px + dx / L * seg; Y[b + j] = py + dy / L * seg; } } }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.T) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } const f = Math.exp(-p.dr * dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vz || p.z > 0) { p.vz -= 160 * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.4; } } }
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; if (f.t > f.T) { floats.splice(i, 1); continue; } f.x += f.vx * dt; f.y += f.vy * dt; f.vy *= Math.exp(-2.5 * dt); }
    for (let i = prims.length - 1; i >= 0; i--) { prims[i].t += dt; if (prims[i].t > prims[i].T) { prims[i] = prims[prims.length - 1]; prims.pop(); } }
    for (let i = gather.length - 1; i >= 0; i--) { gather[i].t += dt; if (gather[i].t > gather[i].T) gather.splice(i, 1); }
  }
  const SQ = [[[0, 0], [1, 0], [2, 1], [3, 1], [4, 0]], [[0, 2], [1, 1], [2, 1], [3, 2], [3, 3]], [[1, 0], [0, 1], [1, 2], [2, 2], [3, 3]], [[0, 0], [0, 1], [1, 2], [2, 1], [3, 1], [4, 2]]];
  const dO = { hgt: 0.13, a: 1, k: 0.62 };
  const drawDecals = () => { for (const d of decals) { const y0 = d.y; if (y0 < -8) continue; for (const [x, y] of SQ[d.r]) GL.rect(Math.round(d.x) + (d.f ? -x : x), Math.round(y0) + y, 1, 1, d.c, dO); } };
  const po = { em: 0, hgt: 0.4, a: 1 };
  function drawLow() {
    for (const p of parts) { const k = 1 - p.t / p.T; po.em = p.em * k; po.hgt = p.z > 0 ? 0.8 : 0.4; po.a = k < 0.4 ? k * 2.5 : 1; GL.rect(Math.round(p.x), Math.round(p.y - p.z), p.s, p.s, p.c, po); }
    for (const p of prims) { const k = p.t / p.T, u = 1 - k; if (p.k === 'beam') { GL.line(p.x0, p.y0, p.x1, p.y1, Math.max(2, (p.w + 2) * u), p.c, { em: 0.55, hgt: 0.9, a: Math.min(1, 0.35 + u) }); if (p.w > 2.4) GL.line(p.x0, p.y0, p.x1, p.y1, Math.max(1, p.w * u * 0.35), C.W, { em: 0.5, hgt: 0.95 }); const n = 5; for (let i = 0; i < n; i++) GL.light(p.x0 + (p.x1 - p.x0) * i / n, p.y0 + (p.y1 - p.y0) * i / n, 13 + p.w * 2, p.c, 0.26 * u); }
      else if (p.k === 'ring') { const r = p.r * (1 - u * u), n = Math.ceil(r * 1.6) + 6, a = u < 0.5 ? u * 2 : 1; for (let i = 0; i < n; i++) { const q = i / n * 6.283; GL.rect(Math.round(p.x + Math.cos(q) * r), Math.round(p.y + Math.sin(q) * r * 0.9), p.w || 1, p.w || 1, p.c, { em: 0.7 * u, hgt: 0.5, a }); } GL.light(p.x, p.y, r + 8, p.c, 0.35 * u); }
      else if (p.k === 'bolt') { let x = p.x, y = p.y, sx = p.sd; for (let i = 0; i < 9; i++) { sx = (sx * 7.13 + 1.7) % 1; const nx = i === 8 ? p.x : p.x + (sx - 0.5) * 13, ny = y - 9; if (ny < 0) break; GL.line(x, y, nx, ny, u > 0.5 ? 2 : 1, i % 2 ? C.W : p.c, { em: 1, hgt: 0.95, a: u * 1.6 }); x = nx; y = ny; } GL.light(p.x, p.y, 22, p.c, 0.8 * u); }
      else if (p.k === 'chain') { const n = 4; let x = p.x0, y = p.y0, sx = p.sd; for (let i = 1; i <= n; i++) { sx = (sx * 7.13 + 1.7) % 1; const e = i === n ? 0 : (sx - 0.5) * 9, nx = p.x0 + (p.x1 - p.x0) * i / n + e, ny = p.y0 + (p.y1 - p.y0) * i / n - e; GL.line(x, y, nx, ny, 1, p.c, { em: 1, hgt: 0.9, a: u * 1.7 }); x = nx; y = ny; } }
      else if (p.k === 'slash') { const a = p.a, r = p.r; for (let i = -4; i <= 4; i++) { const q = a + i * 0.2, rr = r * (0.7 + 0.3 * k); GL.rect(Math.round(p.x + Math.cos(q) * rr), Math.round(p.y + Math.sin(q) * rr), 4 - Math.abs(i) > 1 ? 2 : 1, 4 - Math.abs(i) > 1 ? 2 : 1, p.c, { em: 0.6, hgt: 0.9, a: u * 1.6 }); } }
      else if (p.k === 'glow') GL.light(p.x, p.y, p.r, p.c, p.v * u); }
    for (const g of gather) { const k = g.t / g.T, e = k * k; GL.spr(g.s, g.x + (g.tx - g.x) * e, g.y + (g.ty - g.y) * e - Math.sin(k * 3.14) * 12, { hgt: 1, mix: [1, 0.95, 0.8, k * 0.9], em: k * 0.8, sx: 1 - k * 0.4, sy: 1 - k * 0.4, rot: g.f * k * 2 }); }
  }
  let glyph = {}; const setGlyphs = g => { glyph = g; };
  function drawText(s, x, y, h, c, a) { const k = h / glyph.h; let w = 0; for (const ch of s) w += (glyph[ch]?.w || 0) * k; x -= w / 2; for (const ch of s) { const g = glyph[ch]; if (!g) continue; GL.quad(x - glyph.p * k, y - h / 2, g.q * k, h, g.u0, 0, g.u1, glyph.v, c, a, 1); x += g.w * k; } }
  function drawHigh() {
    for (let i = 0; i < NS; i++) { const s = st[i]; if (!s.on) continue; const a = s.to ? 1 : Math.min(1, (s.life - s.t) * 3); const b = i * NN, am = GL.S * 1.9 * (s.arr ? 0.2 : 1); for (let j = 0; j < NN; j++) { const p = b + Math.max(0, j - 1), q = b + Math.min(NN - 1, j + 1); let dx = X[q] - X[p], dy = Y[q] - Y[p]; const L = Math.hypot(dx, dy) || 1, w = Math.sin(j * 0.85 - s.t * 13 + s.ph) * am * Math.min(1, j * 0.22); cx[j] = X[b + j] - dy / L * w; cy[j] = Y[b + j] + dx / L * w; } GL.yarn(cx, cy, 0, NN, s.w, s.c, a, s.t * 9); }
    const S = GL.S; for (const f of floats) { const k = f.t / f.T, pop = f.t < 0.1 ? 0.6 + f.t * 6 : 1.2 - Math.min(0.2, (f.t - 0.1) * 2), h = 7.2 * S * f.k * pop; drawText(f.s, f.x * S, f.y * S, h, f.c, k > 0.6 ? (1 - k) * 2.5 : 1); }
  }
  const clear = () => { for (const s of st) s.on = 0; decals.length = parts.length = floats.length = prims.length = gather.length = 0; };
  return { strand, part, burst, text, decal, decals, prim, prims, hit, update, drawLow, drawHigh, drawDecals, drawText, setGlyphs, gather, clear, setQ, get flash() { return flash; }, set flash(v) { flash = v; }, get shake() { return shake; }, kick, set onIp(f) { onIp = f; }, get count() { return st.reduce((a, s) => a + (s.on ? 1 : 0), 0); } };
})();
