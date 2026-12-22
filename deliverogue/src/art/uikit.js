/*
 * UI material kit. Every panel, button, slot, bar and tab is painted pixel by pixel from a style recipe, either at a
 * fixed size (canvas HUD) or as a nine-slice source for CSS border-image. 1 art pixel = 1 logical UI pixel.
 */
import { canvas, uiCache, hexRGB, tint, mix, hash, pack, putPixels } from "./engine.js";
/* rim: [light, mid, dark], fill: [top, mid, bottom], tex: hatch | weave | grain | plain, line: outline colour */
export const STYLES = {
  navy: { line: "#0c1026", rim: ["#ffdf8a", "#d9a03a", "#8a5a22"], fill: ["#2c4478", "#243a68", "#1c2e56"], tex: "hatch", in: "#101a38" },
  night: { line: "#0a0d20", rim: ["#7f9ad0", "#4f6aa8", "#2f4478"], fill: ["#1e2f56", "#192848", "#14203c"], tex: "hatch", in: "#0d1530" },
  steel: { line: "#0f1428", rim: ["#e4eefc", "#9fb2d0", "#5f7298"], fill: ["#4a5d86", "#3e5078", "#334366"], tex: "plain", in: "#1f2b4a" },
  gold: { line: "#3a1c0c", rim: ["#fff6c8", "#ffd45a", "#c8802a"], fill: ["#ffc94a", "#f7b030", "#e2901e"], tex: "plain", in: "#a85c14" },
  orange: { line: "#3a120c", rim: ["#ffe0a8", "#ffa850", "#b8481c"], fill: ["#ff8f3a", "#f2742a", "#d8571c"], tex: "plain", in: "#8a2f12" },
  teal: { line: "#06242c", rim: ["#d0fff0", "#6fe8c8", "#1f8a80"], fill: ["#35c0a4", "#26a690", "#1b8878"], tex: "plain", in: "#0f5a56" },
  violet: { line: "#1c0c38", rim: ["#f0dcff", "#c090ff", "#6a3ab0"], fill: ["#8a5ae0", "#7546c8", "#5f34a8"], tex: "plain", in: "#3a1c70" },
  red: { line: "#30080e", rim: ["#ffd0c0", "#ff8a78", "#a82430"], fill: ["#e8483e", "#d03436", "#ac242e"], tex: "plain", in: "#701420" },
  green: { line: "#0c2810", rim: ["#e4ffc8", "#9be860", "#3f8a2c"], fill: ["#5fc048", "#4aa83c", "#388a30"], tex: "plain", in: "#1f5a1c" },
  wood: { line: "#24120a", rim: ["#e8b878", "#b87a42", "#6b3f1e"], fill: ["#8a5a34", "#7a4c2a", "#683e22"], tex: "wood", in: "#40240f" },
  paper: { line: "#3a2414", rim: ["#ffffff", "#f0dcb0", "#b8905a"], fill: ["#fff6e0", "#fbeccb", "#f2deb4"], tex: "grain", in: "#d8b880" },
  slot: { line: "#0a0d20", rim: ["#22335c", "#324a80", "#5f7cb8"], fill: ["#101a34", "#13203e", "#182848"], tex: "plain", in: "#0a1024", inset: 1 },
  glass: { line: "#0a0d20", rim: ["#8fb4e8", "#5a7cb8", "#33508c"], fill: ["#1c2c54", "#17254a", "#131f40"], tex: "hatch", in: "#0d1530", al: 218 },
  dark: { line: "#0a0818", rim: ["#d9a03a", "#a8742a", "#5f3f1a"], fill: ["#1b2242", "#161c38", "#11162c"], tex: "plain", in: "#0a0e20", al: 226 },
  common: { line: "#0f1428", rim: ["#dce8fa", "#93a8cc", "#566c98"], fill: ["#2f4470", "#283c64", "#203254"], tex: "hatch", in: "#141f3c" },
  rare: { line: "#081c38", rim: ["#b8ecff", "#4ab4ff", "#1f64b8"], fill: ["#1f4f8e", "#1a447c", "#153868"], tex: "hatch", in: "#0c2448" },
  epic: { line: "#1c0c38", rim: ["#ecc8ff", "#b870ff", "#6a34b0"], fill: ["#4f3090", "#44287e", "#38206a"], tex: "hatch", in: "#1f1044" },
  legend: { line: "#361404", rim: ["#fff8c0", "#ffc83a", "#c8701c"], fill: ["#8a4a24", "#783e1e", "#643218"], tex: "hatch", in: "#3a1a0a" },
  evo: { line: "#2a0a30", rim: ["#fff0ff", "#ff8ae0", "#a83aa8"], fill: ["#6a2f80", "#5a2670", "#4a1e5e"], tex: "weave", in: "#2c0e3a" },
  off: { line: "#14182a", rim: ["#7a86a0", "#5f6a84", "#434c66"], fill: ["#3f4860", "#384056", "#31384c"], tex: "plain", in: "#242a3c" },
};
const RGB = (h) => { const c = hexRGB(h); return c; };
/** Paint a plate. o: r corner cut, lip (extra 3D bottom, buttons), press, rivet, flat (no centre: transparent), th rim thickness */
export function plate(w, h, style, o = {}) { w = Math.max(4, Math.round(w)); h = Math.max(4, Math.round(h));
  const key = `pl:${w}:${h}:${style}:${JSON.stringify(o)}`; return uiCache.get(key, () => {
    const S = STYLES[style] || STYLES.navy, r = o.r ?? 5, lip = o.lip ?? 0, th = o.th ?? 2, al = S.al || 255, px = new Uint32Array(w * h), H = h - (o.press ? 0 : lip), y0 = o.press ? lip : 0, c = { line: RGB(S.line), rl: RGB(S.rim[0]), rm: RGB(S.rim[1]), rd: RGB(S.rim[2]), ft: RGB(S.fill[0]), fm: RGB(S.fill[1]), fb: RGB(S.fill[2]), in: RGB(S.in), hi: RGB(mix(S.fill[0], "#ffffff", 0.16)), lipc: RGB(tint(S.fill[2], -0.12)), lipd: RGB(tint(S.fill[2], -0.2)) };
    const put = (x, y, q, a = 255) => { px[y * w + x] = pack(q[0], q[1], q[2], a); };
    /* distance to a stepped round corner */
    const dist = (x, y, W, HH) => { const dx = Math.min(x, W - 1 - x), dy = Math.min(y, HH - 1 - y); if (dx < r && dy < r) { const u = r - dx - 0.5, v = r - dy - 0.5; return r - Math.hypot(u, v); } return Math.min(dx, dy) + 0.5; };
    const bh = (o.press ? H - lip : H);
    if (lip && !o.press) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = dist(x, y, w, h); if (d <= 0) continue; put(x, y, d < 1 ? c.line : y >= h - 2 ? c.lipd : c.lipc); }
    for (let y = 0; y < bh; y++) for (let x = 0; x < w; x++) {
      const d = dist(x, y, w, bh), Y = y + y0; if (d <= 0) continue; if (d < 1) { put(x, Y, c.line); continue; } const top = Math.min(y, bh - 1 - y) <= Math.min(x, w - 1 - x) ? y < bh / 2 : x < w / 2;
      if (d < 1 + th) { const lt = S.inset ? !top : top; put(x, Y, d < 2 ? (lt ? c.rl : c.rm) : lt ? c.rm : c.rd); continue; } if (d < 2 + th) { put(x, Y, c.in, 255); continue; } if (o.flat) continue;
      const q = (y - 2 - th) / Math.max(1, bh - 2 * (2 + th)); let f = q < 0.34 ? c.ft : q < 0.72 ? c.fm : c.fb; if (!S.inset && d < 3 + th && y < bh / 2 && Math.min(x, w - 1 - x) > y) f = c.hi; let k = 0;
      if (S.tex === "hatch") k = (x + y) % 6 === 0 ? 7 : 0; else if (S.tex === "weave") k = (x + y) % 6 === 0 || (x - y + 600) % 6 === 0 ? 8 : 0; else if (S.tex === "grain") k = hash(x, y, 3) > 0.93 ? -9 : 0; else if (S.tex === "wood") k = hash(y, Math.floor((x + hash(y, 1) * 20) / 11), 5) > 0.72 ? -10 : hash(y, 2, 9) > 0.85 ? 8 : 0;
      put(x, Y, [Math.max(0, Math.min(255, f[0] + k)), Math.max(0, Math.min(255, f[1] + k)), Math.max(0, Math.min(255, f[2] + k))], al);
    }
    if (o.rivet) for (const [X, Y] of [[r + 1, r + 1], [w - r - 3, r + 1], [r + 1, H - r - 3], [w - r - 3, H - r - 3]]) { put(X, Y, c.rl); put(X + 1, Y, c.rm); put(X, Y + 1, c.rm); put(X + 1, Y + 1, c.rd); }
    return { img: putPixels(px, w, h), w, h, ax: 0, ay: 0, glows: [] };
  });
}
/** Fill gradient of a style as hard-stopped CSS bands (used behind the nine-slice frame). */
export const bands = (style) => { const S = STYLES[style]; return `linear-gradient(180deg, ${S.fill[0]} 0 34%, ${S.fill[1]} 34% 72%, ${S.fill[2]} 72% 100%)`; };
/** Small tiling texture for panel interiors. */
export function texture(kind) { return uiCache.get("tx:" + kind, () => { const n = 24, px = new Uint32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0, w = 1; if (kind === "hatch") a = (x + y) % 6 === 0 ? 14 : 0; else if (kind === "weave") a = (x + y) % 6 === 0 || (x - y + 240) % 6 === 0 ? 16 : 0; else if (kind === "grain") { a = hash(x, y, 3) > 0.92 ? 22 : 0; w = 0; } else if (kind === "wood") { const q = hash(y, Math.floor(x / 12), 5); a = q > 0.7 ? 26 : 0; w = 0; } else if (kind === "stars") a = hash(x, y, 8) > 0.988 ? 70 : 0; else if (kind === "rays") a = ((x + y) >> 2) & 1 ? 12 : 0; px[y * n + x] = pack(w * 255, w * 255, w * 255, a); } return { img: putPixels(px, n, n), w: n, h: n, ax: 0, ay: 0, glows: [] }; }); }
/** Gauge: v 0..1, colours [light, base, dark], optional ghost value and tick marks. */
export function gaugeBase(w, h) { return uiCache.get(`gb:${w}:${h}`, () => { const px = new Uint32Array(w * h), L = pack(10, 8, 24), I = pack(28, 34, 62), D = pack(18, 22, 44), R = pack(94, 116, 170); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = (x === 0 || x === w - 1) && (y === 0 || y === h - 1); if (c) continue; px[y * w + x] = x === 0 || y === 0 || x === w - 1 || y === h - 1 ? L : y === 1 ? D : y === h - 2 && h > 6 ? I : I; } void R; return { img: putPixels(px, w, h), w, h, ax: 0, ay: 0, glows: [] }; }); }
export const GAUGE = { hp: ["#ffa08a", "#f0503e", "#b02a34"], pkg: ["#ffe08a", "#f2a531", "#b8681c"], enemy: ["#ff8a78", "#e23e36", "#9c2030"], elite: ["#ffe27a", "#ff9a2e", "#c2501c"], boss: ["#ff9a6a", "#e8402e", "#9c1c34"], boss2: ["#ffb85a", "#f0701e", "#a8381c"], boss3: ["#ff7ab0", "#d8246a", "#7a1450"], xp: ["#a8f4ff", "#38b8f0", "#1f74c0"], time: ["#fff0a0", "#ffc52e", "#c8801c"], good: ["#a8ffd8", "#3fcf9a", "#1f8a72"], off: ["#8a94ac", "#646e88", "#464e66"], violet: ["#e4c8ff", "#a86af0", "#6a34b0"] };
export { canvas };
