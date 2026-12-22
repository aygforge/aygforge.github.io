/*
 * MenuArt scene: the active courier rides through the restaurant street at night. Three parallax depths, lit shop
 * windows, waving customers, street lamps and a headlight. With reduced motion the street stands still.
 */
import { R, screenSpace, bl, blA, blL, light, flushLights, shadowSprite, vr } from "./core.js";
import { sky, skyline, street, lamp, shopfront, LAYOUT, courierHero, courierFrame, customer, yard } from "../art/index.js";
import { EPISODES } from "../data/world.js";
import { Save } from "../core/save.js";
let X = null, T = 0; const puffs = [];
const mod = (a, n) => ((a % n) + n) % n;
export function drawMenu(dt) {
  screenSpace(); const h = R.h, L = LAYOUT(h), c = R.c; T += dt; let skin = "SKIN_DEFAULT", ep = 0; try { const d = Save.data; skin = d.cosmetics.selected; ep = Math.min(9, Math.floor((d.unlocked - 1) / 12)); } catch { /* boot */ }
  if (X == null) X = ep * L.pitch - 96; if (!R.calm) X += dt * 34;
  c.drawImage(sky(h).img, 0, 0);
  if (!R.calm) for (let i = 0; i < 7; i++) { const k = 0.5 + 0.5 * Math.sin(T * (1.4 + i * 0.3) + i * 2); if (k > 0.86) { c.fillStyle = "#ffffff"; c.fillRect((i * 97 + 23) % 350, 64 + ((i * 53) % Math.max(60, h * 0.3)), 1, 1); } }
  for (const d of [0, 1]) { const s = skyline(d), o = -mod(X * (d ? 0.42 : 0.18), 480); for (let x = o; x < 360; x += 480) c.drawImage(s.img, Math.round(x * R.k) / R.k, L.base - s.h + (d ? 4 : -8)); }
  const st = street(), o = -mod(X, st.w); for (let x = o; x < 360; x += st.w) c.drawImage(st.img, Math.round(x * R.k) / R.k, L.base);
  const i0 = Math.floor((X - 110) / L.pitch), i1 = Math.floor((X + 470) / L.pitch);
  for (let i = i0; i <= i1; i++) { const e = EPISODES[mod(i, 10)], x = i * L.pitch - X + 96; blL(shopfront(e), x, L.base + 5, null, 0.8); }
  for (let i = i0; i <= i1; i++) {
    const e = EPISODES[mod(i, 10)], x = i * L.pitch - X + 96, v = mod(i * 7, 6), f = R.calm ? 0 : Math.floor(T * 5 + i) & 3, near = Math.abs(x + 96 - 150) < 90;
    bl(yard(e, mod(i, 3)), x - 88, L.base + 14); const lx = x + 103; bl(shadowSprite(9, 3), lx, L.base + 24); blL(lamp(), lx, L.base + 25, null, 1);
    bl(shadowSprite(9, 4), x + 82, L.base + 19); bl(customer(e, v, f, near ? 1 : 0), x + 82, L.base + 19 - (near && !R.calm ? Math.abs(Math.sin(T * 8)) * 3 : 0));
  }
  /* traffic on the far lane */
  if (!R.calm) { const u = mod(T * 58, 1500) - 100; if (u < 520) { const x = 420 - u, k = ["SKIN_COFFEE", "SKIN_FARMER", "SKIN_NEON", "SKIN_MONSTERTR", "SKIN_HAZARDOUS"][Math.floor((T * 58) / 1500) % 5]; bl(shadowSprite(18, 4), x, L.base + 58); bl(courierFrame(k, 2, "ride", Math.floor(T * 14), 0, 0), x, L.base + 59); light(x - 22, L.base + 40, 26, "#ffe9b0", 0.5); } }
  /* hero */
  const hx = 172, hy = L.base + 97, s = courierHero(skin, 3, R.calm ? "idle" : "ride", R.calm ? 0 : Math.floor(T * 12), 1.6, 0);
  if (!R.calm && !R.low && vr() < dt * 16) puffs.push([hx - 44, hy - 6, 0, vr()]); bl(shadowSprite(46, 7), hx - 2, hy); for (let i = 0; i < 10; i++) { const x = hx + 26 + i * 13, e = (i + 1) / 10; c.fillStyle = `rgba(255,236,170,${0.3 * (1 - i / 10)})`; c.fillRect(x, hy - 36 + i * 1.6, 13, 6 + e * 32); c.fillRect(x, hy - 32 + i * 1.6, 13, 2 + e * 22); }
  for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p[2] += dt; p[0] -= dt * 62; p[1] -= dt * (6 + p[3] * 10); if (p[2] > 0.9) { puffs.splice(i, 1); continue; } c.globalAlpha = 0.34 * (1 - p[2] / 0.9); c.fillStyle = "#c8c4e8"; const r = Math.round(2 + p[2] * 6); c.fillRect(Math.round(p[0] - r), Math.round(p[1] - r + 1), r * 2, r * 2 - 2); c.fillRect(Math.round(p[0] - r + 1), Math.round(p[1] - r), r * 2 - 2, r * 2); c.globalAlpha = 1; }
  blL(s, hx, hy, null, 1); flushLights(); void blA;
}
