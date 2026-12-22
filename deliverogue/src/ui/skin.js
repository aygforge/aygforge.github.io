/*
 * UI skin: turns the pixel plates of src/art/uikit.js into CSS custom properties at start-up. The stylesheet never
 * references a file; every frame, button, bar, toggle, ribbon and texture below is painted by code.
 *   --f-<style>  panel frame (nine-slice, 4 px)      --k-<style>  matching fill bands
 *   --b-<style>  raised button (4/4/7/4)             --d-<style>  the same button pressed
 */
import { STYLES, bands, texture, plate, Pix, canvas, putPixels, pack, hexRGB, mix, tint, hash } from "../art/index.js";

const url = (s) => `url(${(s.img || s).toDataURL()})`;
/** Makes the stretch zones of a nine-slice image uniform, so a long frame never shows a colour step half way. */
function nine(s, l, r = l, t = l, b = l) {
  const src = s.img || s, w = src.width, h = src.height, c = canvas(w, h), g = c.getContext("2d"), x0 = (w >> 1) - 2, x1 = (w >> 1) + 1, y0 = (h >> 1) - 2, y1 = (h >> 1) + 1; g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0); g.clearRect(l, 0, w - l - r, h); g.clearRect(0, t, w, h - t - b);
  for (let x = l; x < w - r; x++) { g.drawImage(src, x0, 0, 1, t, x, 0, 1, t); g.drawImage(src, x1, h - b, 1, b, x, h - b, 1, b); } for (let y = t; y < h - b; y++) { g.drawImage(src, 0, y0, l, 1, 0, y, l, 1); g.drawImage(src, w - r, y1, r, 1, w - r, y, r, 1); } g.drawImage(src, x0, y0, 1, 1, l, t, w - l - r, h - t - b); return c;
}
const rows = (w, h, fn) => { const px = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn(x, y); if (c) { const q = hexRGB(c); px[y * w + x] = pack(q[0], q[1], q[2], c.length > 7 ? parseInt(c.slice(7, 9), 16) : 255); } } return putPixels(px, w, h); };
/** Large window frame: double metal rim, corner brackets with bolts. 16 px slices, 48 x 48. */
function windowFrame(rim, dark, fill, accent) {
  const n = 48, L = "#0a0c20", D = (x, y) => { const dx = Math.min(x, n - 1 - x), dy = Math.min(y, n - 1 - y), r = 7; if (dx < r && dy < r) { const u = r - dx - 0.5, v = r - dy - 0.5; return r - Math.hypot(u, v); } return Math.min(dx, dy) + 0.5; };
  return rows(n, n, (x, y) => {
    const d = D(x, y), dx = Math.min(x, n - 1 - x), dy = Math.min(y, n - 1 - y), lit = y < n / 2 ? Math.min(y, n - 1 - y) <= Math.min(x, n - 1 - x) || x < n / 2 : x < n / 2 && Math.min(y, n - 1 - y) > Math.min(x, n - 1 - x);
    if (d <= 0) return null; if (d < 1) return L; const bracket = (dx < 15 && dy < 15) && (dx < 8 || dy < 8), bolt = Math.hypot(dx - 5.5, dy - 5.5);
    if (bolt < 2.1) return dx + (x < n / 2 ? 0 : 0) <= 5 && (y < n / 2 ? dy <= 5 : dy > 5) ? "#fff6d0" : bolt < 1.5 ? rim[1] : rim[2]; if (bolt < 3.1) return dark;
    if (d < 2) return lit ? rim[0] : rim[1]; if (d < 4) return lit ? rim[1] : rim[2]; if (d < 5) return bracket ? rim[1] : dark;
    if (bracket) { if (dx === 14 || dy === 14 || (dx >= 7 && dy >= 7)) return dx === 14 || dy === 14 || dx === 7 || dy === 7 ? dark : null; return d < 7 ? rim[1] : lit ? rim[1] : rim[2]; }
    if (d < 6) return accent; if (d < 7) return dark; return fill;
  });
}
/** Cloth ribbon with folded swallow tails. Slices: 26 px left / right. */
function ribbon(a, b, c, rim) { const w = 72, h = 40; return rows(w, h, (x, y) => { const X = x < w / 2 ? x : w - 1 - x, L = "#0c0a1c"; if (X < 20) { const Y = y - 8, cut = Math.abs(Y - 15.5) < 15.5 ? (15.5 - Math.abs(Y - 15.5)) * 0.5 : 0; if (Y < 0 || Y > 31 || X < cut) { if (X < 14) return null; } else { if (Y === 0 || Y === 31 || X < cut + 1) return L; if (X < 14 || y > 33) { return Y < 4 || Y > 27 ? rim[2] : X > 10 && y > 6 ? tint(c, -0.1) : c; } } }
    if (X < 14 || y > 33) { return X >= 14 && X < 20 && y > 33 && y - 33 <= (X - 13) ? L : null; } if (X === 14 || y === 0 || y === 33) return L; if (y < 3 || y > 30) return y === 1 || y === 30 + 1 ? rim[0] : rim[1]; if (y === 3 || y === 30) return tint(b, -0.16); return y < 13 ? a : y < 23 ? b : c; }); }
/** Hanging wooden shop sign, slices 14 px, chains included on top. */
function sign() { const w = 60, h = 40; return rows(w, h, (x, y) => { const X = Math.min(x, w - 1 - x), L = "#1c0e08"; if (y < 7) { if (X >= 8 && X <= 11) { const k = y % 4; return k < 2 ? (X === 8 || X === 11 ? "#3a4058" : k === 0 ? "#c8d4e8" : "#8a98b4") : X === 9 || X === 10 ? (X === 9 ? "#e8f0fc" : "#6f7c98") : null; } return null; } const Y = y - 7, H = h - 7, d = Math.min(X, Y, H - 1 - Y); if (X + Y < 2 || X + H - 1 - Y < 2) return null; if (d === 0 || X + Y < 3 || X + H - 1 - Y < 3) return L; if (Math.hypot(X - 9.5, Y - 4.5) < 1.8) return X === 9 && Y <= 4 ? "#fff0c0" : "#c89a4a"; if (d === 1) return Y < 3 ? "#f0c088" : "#b87a42"; if (d === 2) return "#6b3f1e"; if (d === 3) return "#40240f"; const p = Math.floor((Y - 4) / 8), g = hash(y, Math.floor((x + hash(y, 1) * 20) / 9), 5); if ((Y - 4) % 8 === 7) return "#4f2e16"; return g > 0.8 ? "#6f4526" : p % 2 ? "#7d4f2c" : "#8a5a34"; }); }
function toggle(on) { const p = new Pix(52, 28, 26, 14), k = on ? 11 : -11; p.box(0, 1, 48, 22, "#0a0d20/m", { r: 11, bv: 0 }); p.box(0, 0, 48, 22, on ? "#1f8f84/m" : "#28335a/m", { r: 11, bv: 2 }); p.box(0, 0.6, 42, 15, on ? "#35d0ae/m" : "#141c38/m", { r: 7, bv: 1.4, t: on ? 0 : -0.4 }); if (on) { p.map(-11, 0, ["....x", "...xx", "x.xx.", "xxx..", ".x..."], { x: "#eafff6" }); } else { p.map(11, 0, ["x...x", ".x.x.", "..x..", ".x.x.", "x...x"], { x: "#6478ac" }); } p.ell(k, 0, 10, 10, on ? "#fff4d8/l" : "#8a98c0/l"); p.ell(k, 0, 6.6, 6.6, on ? "#ffd45a/x" : "#5f6c98/x", { nl: 1, t: 0.2 }); return p.sprite(); }
function badge() { return plate(16, 16, "red", { r: 6, th: 1 }); }
function gaugeFrame() { const n = 12; return rows(n, n, (x, y) => { const c = (x === 0 || x === n - 1) && (y === 0 || y === n - 1), X = Math.min(x, n - 1 - x), Y = Math.min(y, n - 1 - y); if (c) return null; if (X === 0 || Y === 0) return "#0a0a1c"; if (X === 1 || Y === 1) { if (X === 1 && Y === 1) return "#0a0a1c"; return y > n / 2 || x > n / 2 ? "#5f78b0" : "#2a3866"; } return null; }); }
/** Bar filling: bright cap line, body, shaded foot and a diagonal glint every 12 px. */
function gaugeFill([a, b, c]) { const w = 12, h = 10; return rows(w, h, (x, y) => { const g = (x + y) % 12 < 2; if (y < 2) return y === 0 ? mix(a, "#ffffff", 0.4) : a; if (y > 7) return c; return g ? mix(b, a, 0.5) : b; }); }
const rivet = () => rows(5, 5, (x, y) => { const d = Math.hypot(x - 2, y - 2); return d > 2.4 ? null : d > 1.7 ? "#0c1026b0" : x + y < 4 ? "#fff0b8" : x + y > 4 ? "#8a5a22" : "#d9a03a"; });
const lattice = () => rows(16, 16, (x, y) => ((x + y) % 16 === 0 || (x - y + 16) % 16 === 0 ? "#ffffff0e" : null));
const scan = () => rows(4, 4, (x, y) => (y % 2 ? null : "#7fe7ff12"));
/** Pedestal used by the garage turntable: ribbed drum, brushed plate, lamp ring and a glowing core. */
function pedestal() {
  const p = new Pix(170, 70, 85, 26); p.ell(0, 16, 78, 21, "#1c2850/m", { f: 0.6 }); p.box(0, 9, 156, 13, "#46568c/m", { r: 5, cyl: "x" }); for (let i = -9; i <= 9; i++) { const x = Math.sin(i / 9.4 * 1.57) * 76, y = 22 + Math.cos(i / 9.4 * 1.57) * 6 - 6; p.line(x, y - 11, x, y - 3, "#24315c"); }
  p.ell(0, 1, 79, 20, "#6f88c8/m", { f: 0.6 }); p.ell(0, 0, 75, 18, "#4a60a0/m", { nl: 1, f: 0.6 }); p.ell(0, 0, 63, 14.4, "#2a3c70/m", { nl: 1, f: 0.6 }); p.ell(0, 0, 60, 13.2, "#385092/m", { nl: 1, f: 0.6 }); p.ell(0, 0, 40, 8.4, "#4fa8e0/m", { nl: 1, f: 0.6 }); p.ell(0, 0, 37, 7.4, "#2f5aa0/m", { nl: 1, f: 0.6 });
  for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; p.px(Math.cos(a) * 69, Math.sin(a) * 16.2, i % 2 ? "#ffe08a" : "#ff9a3a"); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.box(s * (13 + i * 10), 19.4 - i * 1.3, 6, 3, i === 1 ? "#ffd45a/e" : "#5fe8c8/e", { r: 0.8, nl: 1 }); p.box(0, 20, 14, 5, "#7fe7ff/e", { r: 1, nl: 1 }); return p.sprite();
}

export function injectSkin() {
  if (document.getElementById("skin")) return; const v = {}; const T = 28;
  for (const s of Object.keys(STYLES)) { v["f-" + s] = url(nine(plate(T, T, s, { flat: 1 }), 4)); v["k-" + s] = bands(s); v["b-" + s] = url(nine(plate(T, T + 3, s, { r: 5, lip: 3, flat: 1 }), 4, 4, 4, 7)); v["d-" + s] = url(nine(plate(T, T + 3, s, { r: 5, lip: 3, press: 1, flat: 1 }), 4, 4, 7, 4)); }
  for (const t of ["hatch", "weave", "grain", "wood", "stars"]) v["t-" + t] = url(texture(t)); v["t-lattice"] = url(lattice()); v["t-scan"] = url(scan());
  v["w-navy"] = url(nine(windowFrame(["#ffe9a8", "#e0a83c", "#8a5a22"], "#141a34", "#22325e", "#4f6aa8"), 16)); v["w-red"] = url(nine(windowFrame(["#ffc8b0", "#e0604a", "#8a2430"], "#1c0e24", "#3a1f3c", "#a8485a"), 16)); v["w-gold"] = url(nine(windowFrame(["#fff8d0", "#ffc83a", "#a8641c"], "#2a1420", "#4a2c34", "#d98a2c"), 16));
  v["r-gold"] = url(ribbon("#ffb43a", "#f2952a", "#d9741c", ["#fff4c0", "#ffd860", "#a8541a"])); v["r-red"] = url(ribbon("#c84a4a", "#ac3642", "#8a2638", ["#ffc0b0", "#e87868", "#5a1626"])); v["r-blue"] = url(ribbon("#3f8fe0", "#2f74c4", "#2459a0", ["#c8ecff", "#7fc4ff", "#163a74"]));
  v.sign = url(sign()); v["tog-on"] = url(toggle(1)); v["tog-off"] = url(toggle(0)); v.badge = url(badge()); v.gauge = url(nine(gaugeFrame(), 2)); v.rivet = url(rivet()); v.pedestal = url(pedestal());
  for (const [k, c] of Object.entries({ gold: ["#ffe88a", "#ffbe2e", "#d9801c"], cyan: ["#a8f4ff", "#38b8f0", "#1f74c0"], green: ["#c0ffb0", "#5fd048", "#2f8f38"], red: ["#ffb0a0", "#f0503e", "#a82a34"], violet: ["#e8ccff", "#a86af0", "#6a34b0"] })) v["g-" + k] = url(gaugeFill(c));
  const st = document.createElement("style"); st.id = "skin"; st.textContent = ":root{" + Object.entries(v).map(([k, x]) => `--${k}:${x};`).join("") + "}"; document.head.appendChild(st);
}
export { canvas };
