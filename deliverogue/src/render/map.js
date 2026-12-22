/* EnvironmentArt runtime: baked chunks, y-sorted overhangs, animated furniture, stations, ambience. */
import { R, bl, blL, blA, light, shadow, vr } from "./core.js";
import { T } from "./text.js";
import { add } from "./fxlist.js";
import * as tele from "./tele.js";
import { prop, pickupStation, healStation, checkpoint, customer, cart, gate, puffSprite, heartBit, uiIcon, canvas, uiCache, hash, chunkSteps } from "../art/index.js";
import { GS } from "../core/state.js";
import { MapBuilder } from "../core/world.js";
import { txt } from "../core/i18n.js";
const floor = Math.floor, sin = Math.sin, CH = () => MapBuilder.CH_ROWS * 24, vis = [];
export function drawGround(world, camY) {
  const H = CH(), a = Math.max(0, floor(camY / H)), b = floor((camY + R.h) / H); vis.length = 0; for (let i = a; i <= b + 1 && i * MapBuilder.CH_ROWS < world.rows; i++) { if (i > b && !world.chunks.has(i)) continue; const q = MapBuilder.chunk(world, i); vis.push(q); if (i <= b) R.c.drawImage(q.base, 0, q.y); }
}
let job = null;
/** Bakes chunks around the camera in slices of `ms` per frame, so riding into new ground never costs a visible frame. */
export function warmChunks(world, camY, far = 1, ms = 3) {
  if (job && (job.world !== world || world.chunks.has(job.i))) job = null;
  if (!job) { const N = MapBuilder.CH_ROWS, n = Math.ceil(world.rows / N), a = floor(camY / CH()); for (let k = 0; k <= Math.max(far, 1) && !job; k++) for (const i of [a - k, a + k]) if (i >= 0 && i < n && !world.chunks.has(i)) { job = { world, i, r0: i * N, g: chunkSteps(world, i * N, Math.min(world.rows, (i + 1) * N)) }; break; } if (!job) return false; }
  const t = performance.now(); let r; do r = job.g.next(); while (!r.done && performance.now() - t < ms); if (r.done) { world.chunks.set(job.i, r.value); job = null; } return true;
}
/** On-demand bake; continues the sliced job when it is already under way. */
export function chunkNow(world, r0, r1) { let g = chunkSteps(world, r0, r1), r; if (job && job.world === world && job.r0 === r0) { g = job.g; job = null; } do r = g.next(); while (!r.done); return r.value; }
const V0 = () => R.camY - 70, V1 = () => R.camY + R.h + 90;
export function sortStatics(L) {
  const a = V0(), b = V1(), c = R.c; for (const q of vis) {
    for (const s of q.strips) if (s.y + s.h > a && s.y < b) L.push({ y: s.key, f: () => c.drawImage(s.img, s.sx, s.sy, s.w, s.h, s.x, s.y, s.w, s.h) });
    for (const d of q.dyn) if (d.y > a && d.y < b) L.push({ y: d.key, f: () => blL(prop(d.ep, d.kind, d.v, R.calm ? d.ph : (floor(R.now * 7) + d.ph) & 3), d.x, d.y) });
    if (!R.low) for (const g of q.glows) if (g.y > a && g.y < b) light(g.x, g.y, g.r, g.c, g.s * (R.calm ? 1 : 0.9 + 0.1 * sin(R.now * 5 + g.x)));
  }
}
/** Steam from machines, dust motes and district specific drifting particles. */
const AMB = { COF: ["#f4e8d8", "steam"], BRG: ["#fff0c0", "steam"], SUS: ["#ffb8cc", "petal"], DON: ["#ffb05a", "ember"], DES: ["#ff9ac8", "sugar"], PIZ: ["#ff9a3a", "ember"], VEG: ["#c8f06a", "pollen"], FSH: ["#d8f4ff", "bubble"], KUM: ["#e8d8a8", "dust"], TAC: ["#ffd23f", "confetti"] };
export function ambience(ep) {
  if (R.low || R.calm) return; for (const q of vis) for (const s of q.amb) { if (s.y < V0() || s.y > V1()) continue; if (vr() < 0.045) add({ x: s.x + (vr() - 0.5) * 8, y: s.y, vx: (vr() - 0.5) * 6, vy: -14 - vr() * 8, dur: 1.1, n: 6, z: s.y + 60, a: 0.62, sprite: (k) => puffSprite("#f8f4f0", 6, k) }); }
  if (vr() < 0.16) { const [col, kind] = AMB[ep] || AMB.COF, x = 48 + vr() * 264, y = R.camY + vr() * R.h, sw = vr() * 6; add({ x, y, vx: kind === "petal" || kind === "confetti" ? 8 : 0, vy: kind === "ember" || kind === "bubble" ? -16 : kind === "petal" || kind === "confetti" ? 14 : -4, dur: 2.6, z: null, draw(c, u, e) { const a = sin(u * Math.PI) * 0.75, X = Math.round(e.x + sin(e.t * 2 + sw) * 6), Y = Math.round(e.y); c.globalAlpha = a; c.fillStyle = kind === "confetti" ? ["#e0407a", "#1f9aa8", "#ffc83a"][floor(sw) % 3] : col; if (kind === "bubble") { c.fillRect(X, Y - 1, 2, 1); c.fillRect(X - 1, Y, 1, 2); c.fillRect(X + 2, Y, 1, 2); c.fillRect(X, Y + 2, 2, 1); } else c.fillRect(X, Y, kind === "petal" || kind === "confetti" ? 2 + (floor(e.t * 5) & 1) : kind === "sugar" ? 2 : 1, kind === "confetti" ? 3 - (floor(e.t * 5) & 1) : kind === "petal" || kind === "sugar" ? 2 : 1); c.globalAlpha = 1; if (kind === "ember") light(X, Y, 7, "#ff8a2a", a * 0.5); } }); }
}
/* delivery bay: marching hazard-free frame, tile pulse, chevrons, stencil text */
export function drops() {
  const W = GS.world, run = GS.run, multi = W.drops.length > 1; for (const d of W.drops) {
    const cur = d === W.drop && run.picked, w = d.x1 - d.x0, h = d.y1 - d.y0; if (d.y1 < V0() || d.y0 > V1()) continue; const g = R.G.at(d.cy, h / 2 + 40), p = 0.5 + 0.5 * sin(R.t * 4);
    if (d.done) { g.fillStyle = "rgba(20,30,44,.32)"; g.fillRect(d.x0, d.y0, w, h); bl(uiIcon("check", 24), d.cx, d.cy); continue; }
    if (cur) { g.fillStyle = `rgba(120,255,214,${0.13 + p * 0.13})`; g.fillRect(d.x0 + 5, d.y0 + 5, w - 10, h - 10); const s = 6 + floor(p * 3), L = 13; g.fillStyle = "#eafff4"; for (const [X, Y, a, b] of [[d.x0 + s, d.y0 + s, 1, 1], [d.x1 - s, d.y0 + s, -1, 1], [d.x0 + s, d.y1 - s, 1, -1], [d.x1 - s, d.y1 - s, -1, -1]]) { g.fillRect(a > 0 ? X : X - L, b > 0 ? Y : Y - 3, L, 3); g.fillRect(a > 0 ? X : X - 3, b > 0 ? Y : Y - L, 3, L); } light(d.cx, d.cy, 60, "#7affd8", 0.3 + p * 0.2); const lift = floor(p * 4); g.fillStyle = "#ffd23f"; for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) g.fillRect(d.cx - 5 + k, d.cy - 16 - lift + i * 0 + k, 11 - k * 2, 1); }
    T(multi ? `${txt("deliveryWord")} ${d.idx + 1}/${W.drops.length}` : txt("deliveryWord"), d.cx, d.cy + 3, w > 84 || !multi ? 10 : 10, cur ? "#fff6dc" : "#a8c8c0", { out: "#143c36", sh: 1, al: cur ? 1 : 0.75 });
  }
}
const lifts = new WeakMap();
export function gates(L) { const W = GS.world; if (!W.arena) return; let st = lifts.get(W); if (!st) lifts.set(W, (st = { entry: 0, exit: 6, eo: 0 })); for (const k of ["entry", "exit"]) { const P = W.gates[k]; if (!P.length) continue; const on = W.block[P[0]], tgt = on ? 6 : 0; st[k] += Math.sign(tgt - st[k]) * Math.min(Math.abs(tgt - st[k]), R.dt * 16); const y = (floor(P[0] / 15) + 1) * 24; if (y < V0() - 40 || y > V1() + 40) continue; for (const i of P) { const x = (i % 15) * 24 + 12; L.push({ y: y - 6, f: () => blL(gate(W.ch.ep, Math.round(st[k]), k === "exit" && on, floor(R.now * 5) & 3), x, y) }); } } }
export function stations(L) {
  const W = GS.world, run = GS.run, ep = W.ch.ep, f = floor(R.t * 5) & 3, a = V0(), b = V1();
  const P = W.pickup; if (P.y > a && P.y < b + 60) { if (!run.picked) { const g = R.G.at(P.y + 6, 24), p = 0.5 + 0.5 * sin(R.t * 4); for (let i = 0; i < 2; i++) { const u = (R.t * 0.8 + i * 0.5) % 1; g.strokeStyle = `rgba(255,214,90,${(1 - u) * 0.9})`; g.lineWidth = 2; g.beginPath(); g.ellipse(P.x, P.y + 6, 22 + u * 14, 10 + u * 7, 0, 0, 6.3); g.stroke(); } void p; } L.push({ y: P.y - 6, f: () => { blL(pickupStation(ep, !run.picked, f), P.x, P.y - 2); } }); }
  for (const h of W.heals) if (h.y > a && h.y < b) { if (!h.used) { const g = R.G.at(h.y + 6, 14), p = 0.5 + 0.5 * sin(R.t * 5); g.strokeStyle = `rgba(106,240,200,${0.45 + 0.4 * p})`; g.lineWidth = 2; g.beginPath(); g.ellipse(h.x, h.y + 6, 17 + p * 2, 7 + p, 0, 0, 6.3); g.stroke(); } L.push({ y: h.y, f: () => blL(healStation(h.used, f), h.x, h.y + 8) }); }
  const C = W.checkpoint; if (C && C.y > a && C.y < b) { const g = R.G.at(C.y, 10), o = floor(R.t * 14) % 12; for (let x = 48; x < 312; x++) { const k = (x + o) % 12; g.fillStyle = C.used ? (k < 6 ? "#3fc88a" : "#2a8a68") : k < 6 ? "#ffd84a" : "#2a2440"; g.fillRect(x, C.y - 2, 1, 4); } g.fillStyle = C.used ? "rgba(90,240,170,.16)" : "rgba(255,216,74,.14)"; g.fillRect(48, C.y - 7, 264, 14); for (const x of [58, 302]) L.push({ y: C.y - 6, f: () => blL(checkpoint(C.used, floor(R.now * 6) & 3), x, C.y + 1) }); }
  for (const k of GS.carts) if (k.y > a && k.y < b) { if (!R.low && vr() < 0.1) add({ x: k.x - Math.sign(k.vx) * 20, y: k.y + 6, vy: -8, dur: 0.4, n: 6, z: k.y - 2, a: 0.7, sprite: (q) => puffSprite("#d8d0c8", 4, q) }); L.push({ y: k.y + 8, f: () => { shadow(k.x, k.y + 7, 22, 6); blL(cart(ep, floor(Math.abs(k.x) / 5) & 3), k.x, k.y + 10); } }); }
  for (const d of W.drops) { if (d.y1 < a || d.y0 > b) continue; const fin = d.final, happy = fin ? run.ended && run.success : d.done, x = d.x1 - 15, y = d.y0 + 17, hop = happy ? Math.abs(sin(R.t * 8)) * 6 : 0, who = (W.ch.n || 0) + d.idx * 3; L.push({ y, f: () => { shadow(x, y, 9, 3.6); bl(customer(ep, who, floor(R.t * (happy ? 9 : 3)) & 3, happy), x, y - hop); if (happy && floor(R.t * 3) % 2) bl(heartBit(floor(R.t * 6)), x + 12, y - 46 - hop); else if (!happy && run.picked && d === W.drop) { const q = floor(R.t * 2) % 4; blA(uiIcon("pin", 20), x, y - 56 + (q & 1 ? 1 : 0), 1); } } }); }
}
/** Arena lighting: the room darkens while the boss lives; colour follows the phase. */
export function arenaMood(run, W) {
  const B = run.boss; if (!B || !W.arena || B.state === "idle" || B.state === "dead") return; const A = W.arena, c = R.c, ph = B.phase, col = ["12,8,34", "44,10,30", "58,4,22"][ph], a = [0.2, 0.26, 0.32][ph] * Math.min(1, B.t * 1.4); c.fillStyle = `rgba(${col},${a})`; c.fillRect(-8, R.camY - 8, 376, R.h + 16);
  if (R.low) return; const cols = [["#ffcf7a", "#ffcf7a"], ["#ff9a3a", "#ffb35a"], ["#ff4a5a", "#ff7a3a"]][ph]; for (let i = 0; i < 4; i++) light(i & 1 ? 70 : 290, A.top + 40 + (i >> 1) * (A.bottom - A.top - 80), 70, cols[i & 1], 0.34 + 0.12 * sin(R.t * (3 + ph * 2) + i)); light(B.e.x, B.e.y - 36, 92, cols[0], 0.3 + ph * 0.08);
}
export { tele, canvas, uiCache, hash, chunkSteps };
