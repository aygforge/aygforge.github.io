/*
 * AnimationController for courier, enemies, elites and bosses. Animation state lives in WeakMaps next to the game
 * objects; gameplay timers are only read. Hit reactions shift the drawing, never the world position.
 */
import { R, bl, blA, blL, shadow, light, vr, rgba } from "./core.js";
import { T, fit } from "./text.js";
import { add } from "./fxlist.js";
import { get } from "./forge.js";
import { ANIM, BOSS_ANIM, COURIER_STATES, starBit, flakeBit, iceShell, flameSprite, puffSprite, alertBadge, domeSprite, blastSprite, bossFrame, enemyFrame, heartBit, uiIcon, chip } from "../art/index.js";
import { GS } from "../core/state.js";
import { Save } from "../core/save.js";
import { ENEMIES } from "../data/enemies.js";
import { txt } from "../core/i18n.js";
import { hpBar } from "./hudkit.js";

const mem = new WeakMap(), tops = new Map(), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), floor = Math.floor, sin = Math.sin, cos = Math.cos;
/** Visible height of a creature above its feet, measured from the art. */
export function topOf(sh, boss) { let t = tops.get(sh); if (t === undefined) { const s = boss ? bossFrame(sh, 0, "idle", 0) : enemyFrame(sh, "idle", 0, 1); t = s ? s.ay : 30; tops.set(sh, t); } return t; }
const M = (E) => { let m = mem.get(E); if (!m) { m = { st: E.state, t0: R.t, tot: E.t || 0.4, x: E.x, y: E.y, d: vr() * 80, mv: 0, atk: -9, atkD: 0.3, hit: -9, fl: 0, last: null, cd: E.cd, face: E.face, turn: -9, seen: E.seen, warm: 0, act: E.active, sh: 0, nx: 0 }; mem.set(E, m); } return m; };
const WIND = { windup: 1, mark: 1, aim: 1, charge3: 1, slam: 1 };
/** Advance one creature's controller. Called every frame, also for off-screen ones (cheap). */
function track(E, m) {
  const dx = E.x - m.x, dy = E.y - m.y, d = Math.hypot(dx, dy); m.x = E.x; m.y = E.y; if (d < 30) { m.d += d; m.mv = m.mv * 0.8 + (d / Math.max(0.004, R.dt)) * 0.2; }
  if (E.state !== m.st) { const was = m.st; m.st = E.state; m.t0 = R.t; m.tot = Math.max(0.05, E.t); if (E.state === "leap") m.tot = 0.45; if (WIND[was] && E.state !== "stunned" && !(was === "aim")) { m.atk = R.t; m.atkD = E.state === "strike" ? 0.36 : 0.32; } if (was === "charge" && E.state === "recover") { m.atk = R.t; m.atkD = 0.3; } }
  if ((E.ai === "swarm" || E.ai === "tank") && E.cd > m.cd + 0.2) { m.atk = R.t; m.atkD = 0.34; } m.cd = E.cd;
  if (E.flash > 0 && m.fl <= 0) { m.hit = R.t; m.sh = 1; } m.fl = E.flash; if (E.face !== m.face) { m.face = E.face; m.turn = R.t; }
}
function pick(E, m) {
  const s = E.state, age = R.t - m.t0, n = (k) => ANIM[k][0], prog = (k, u) => [k, clamp(floor(u * n(k)), 0, n(k) - 1)], loop = (k, v = 1) => [k, floor((R.t * ANIM[k][1] * v + E.idx * 1.7) % n(k))], walk = (k = "walk") => [k, floor(m.d / 4.2) % n(k)];
  const ua = (R.t - m.atk) / m.atkD; if (ua >= 0 && ua < 1 && s !== "stunned") return prog("attack", ua);
  switch (s) {
    case "dormant": return ["idle", 0];
    case "alert": return prog("alert", clamp(1 - E.t / 0.55, 0, 0.99));
    case "windup": case "mark": case "charge3": case "slam": case "aim": return prog("windup", clamp(1 - E.t / m.tot, 0, 0.99));
    case "strike": return prog("attack", clamp(age / 0.13, 0, 0.5)); case "leap": return prog("attack", clamp(E.t / 0.45, 0, 0.99));
    case "charge": case "roll": return ["special", floor(m.d / 9) % n("special")];
    case "stunned": return loop("stun"); case "recover": return R.t - m.hit < 0.16 ? prog("hit", (R.t - m.hit) / 0.16) : prog("recover", clamp(1 - E.t / m.tot, 0, 0.99));
    case "return": return walk("return");
  }
  if (R.t - m.hit < 0.17) return prog("hit", (R.t - m.hit) / 0.17);
  return E.active && m.mv > 7 ? walk() : E.ai === "swarm" && E.active ? loop("walk") : loop("idle");
}
/* ------------- corpses: death plays longer than the gameplay object lives ------------- */
export function bury(E) {
  const m = M(E), sh = E.sh, f = E.face < 0 ? -1 : 1; if (E.boss) return; const el = E.d.elite, D = el ? 0.95 : 0.6, col = (E.d.prof && E.d.prof.col) || "#fff1dc", x = E.x, y = E.y, top = topOf(sh), dir = GS.player ? Math.sign(x - GS.player.x) || 1 : 1; m.dead = 1;
  add({ x, y, dur: D, z: y - 1, draw(c, u, e) { const s = get("e", [sh, "death", clamp(floor(u * 8), 0, 7), f, 0], u < 0.05); if (s) e.last = s; if (!e.last) return; shadow(x, y - 1, E.half + 3, undefined, 1 - u); blA(e.last, x + dir * 5 * Math.sqrt(u), y, u > 0.8 ? (1 - u) * 5 : 1, u < 0.12 ? e.last.flash : null); } });
  for (let i = 0; i < (el ? 9 : 4); i++) add({ x: x + (vr() - 0.5) * E.half * 2, y: y - vr() * top * 0.6, vx: (vr() - 0.5) * 40, vy: -12 - vr() * 20, dur: 0.5 + vr() * 0.3, n: 6, d: 0.12 + vr() * 0.2, z: y + 1, sprite: (k) => puffSprite("#efe8e0", 6 + (i % 3) * 2, k) });
  if (el) { for (let i = 0; i < 3; i++) add({ x: x + (vr() - 0.5) * 24, y: y - 14 - vr() * top * 0.6, dur: 0.45, n: 7, d: i * 0.16, z: y + 2, sprite: (k) => blastSprite("lava", 16, k) }); for (let i = 0; i < 12; i++) add({ x, y: y - top * 0.5, vx: (vr() - 0.5) * 170, vy: -90 - vr() * 110, g: 420, dur: 0.95, z: null, sprite: () => chip("#ffd23f", floor(R.t * 14 + i)), n: 1 }); }
}
/** One enemy: shadow, body, statuses, bars. */
export function drawEnemy(E) {
  const m = M(E); if (E.dead) { if (!m.dead) bury(E); return; }
  const top = topOf(E.sh), f = E.face < 0 ? -1 : 1, dorm = E.state === "dormant"; let [st, fr] = pick(E, m); if (dorm) fr = floor(R.t * 2.2 + E.idx) % 6;
  let s = dorm ? get("e", [E.sh, "idle", fr, 1, 1], !m.last) : get("e", [E.sh, st, fr, f, 0], !m.last); if (s) m.last = s; else s = m.last; if (!s) return;
  let x = E.x, y = E.y - (E.jz || 0), img = null; const k = (R.t - m.hit) / 0.14; if (k >= 0 && k < 1) x += (GS.player && GS.player.x < E.x ? 1 : -1) * 2.4 * (1 - k) * (E.d.elite ? 0.5 : 1);
  if (E.state === "windup" || E.state === "alert" || E.state === "slam") { const j = clamp(1 - E.t / m.tot, 0, 1); if (j > 0.5) x += floor(R.t * 40) & 1 ? 0.7 : -0.7; }
  shadow(E.x, E.y - 1, (E.half + (E.d.elite ? 7 : 4)) * (E.jz ? 0.8 : 1), undefined, E.jz ? 0.8 : 1);
  if (E.flash > 0) img = s.flash; else if (E.slowT > 0) img = s.tinted("#8fdcff", 0.36); else if (E.poison) img = s.tinted("#8ae03a", 0.24 + 0.08 * sin(R.t * 8)); else if (E.burn) img = s.tinted("#ff7a1e", 0.16 + 0.12 * sin(R.t * 14)); else if (WIND[E.state] && E.t < 0.16 && floor(R.t * 24) & 1) img = s.tinted("#ffffff", 0.4);
  if (E.d.elite && !R.low) light(E.x, E.y - 6, E.half * 2.4, "#ffb52e", 0.22); blL(s, x, y, img);
  statuses(E, m, x, y, top); if (dorm) return;
  if (E.state === "alert") bl(alertBadge(floor((0.55 - E.t) * 14)), x, y - top - 2);
  if (E.helper && !R.low) for (let i = 0; i < 2; i++) { const a = R.t * 4 + i * Math.PI; if (sin(a) > -0.2) R.c.fillStyle = "#ffb24a", R.c.fillRect(Math.round(x + Math.cos(a) * (E.half + 5)), Math.round(y - top * 0.4 + sin(a) * 4), 2, 2); }
  if (E.d.elite) { if (E.active || E.hp < E.maxHp) eliteBar(E, x, y - top - 13); } else if (E.hp < E.maxHp) hpBar(x - 11, y - top - 7, 22, 4, E.hp / E.maxHp, "enemy");
}
function eliteBar(E, x, y) { const w = 46; hpBar(x - w / 2, y, w, 7, E.hp / E.maxHp, "elite"); T(fit(E.d.name, 92, 10), x, y - 7, 10, "#ffe27a", { c2: "#ffb52e", out: "#3a1424" }); }
function statuses(E, m, x, y, top) {
  const w = E.half, t = R.t;
  if (E.slowT > 0) { blA(iceShell(w + 4, top * 0.9), x, y + 2, Math.min(1, E.slowT * 3)); if (floor(t * 5 + E.idx) % 3 === 0) bl(flakeBit(), x + (((E.idx * 7) % 11) - 5), y - top * 0.7); }
  if (E.burn) { bl(flameSprite("fire", 13, floor(t * 12 + E.idx)), x - w * 0.5, y - top * 0.3); bl(flameSprite("fire", 17, floor(t * 12 + E.idx + 3)), x + w * 0.4, y - top * 0.42); }
  if (E.poison) for (let i = 0; i < 3; i++) { const u = (t * 0.9 + i / 3 + E.idx * 0.13) % 1; R.c.fillStyle = u < 0.6 ? "#b8f05a" : "#6fb83a"; const q = u < 0.7 ? 3 : 2; R.c.fillRect(Math.round(x + sin(i * 2.4 + t) * w), Math.round(y - top * (0.3 + u * 0.7)), q, q); }
  if (E.acid) for (let i = 0; i < Math.min(5, E.acid); i++) { R.c.fillStyle = "#1c2a10"; R.c.fillRect(Math.round(x - 11 + i * 5), Math.round(y - top - 13), 4, 4); R.c.fillStyle = "#d8ff5a"; R.c.fillRect(Math.round(x - 10 + i * 5), Math.round(y - top - 12), 2, 2); }
  if (E.state === "stunned" || (E.vuln > 0 && E.state === "recover")) for (let i = 0; i < 3; i++) { const a = t * 5 + (i * Math.PI * 2) / 3; bl(starBit(floor(t * 6)), x + Math.cos(a) * (w + 3), y - top - 1 + sin(a) * 3); }
}
/** Elite arrival: banner, ground flash, dust ring. */
export function eliteIntro(E) {
  const top = topOf(E.sh), n = E.d.name; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; add({ x: E.x + Math.cos(a) * 8, y: E.y + sin(a) * 4, vx: Math.cos(a) * 60, vy: sin(a) * 28, dur: 0.55, n: 6, z: E.y - 2, sprite: (k) => puffSprite("#e8dcc8", 7, k) }); }
  add({ x: 0, y: 0, dur: 1.7, z: null, draw(c, u) { const a = u < 0.12 ? u / 0.12 : u > 0.82 ? (1 - u) / 0.18 : 1, x = clamp(E.x, 70, 290), y = E.y - top - 34 - (1 - a) * 6; blA(uiIcon("elite", 20), x, y - 13, a); T(n, x, y, 13, "#ffe27a", { c2: "#ff9a2e", out: "#4a1424", al: a }); T(txt("elite"), x, y + 11, 10, "#ffffff", { out: "#a82c1c", al: a }); } });
}
/* ------------------------------------------------ bosses ------------------------------------------------ */
export const boss = { last: null, key: "", ph: 0, shift: -9, dead: null, hit: -9 };
export function resetBoss() { boss.last = null; boss.ph = 0; boss.shift = -9; boss.dead = null; boss.hit = -9; boss.key = ""; boss.from = 0; }
const LOOP = { sweep: 1, ring: 1, chase: 1, dash: 1 };
/** Resolve boss frame from the live state machine: idle/intro/fight(atk stage)/dead. */
export function bossState(B, E, m) {
  const n = (k) => BOSS_ANIM[k][0], pr = (k, u) => clamp(floor(u * n(k)), 0, n(k) - 1), lp = (k) => floor(R.t * BOSS_ANIM[k][1]) % n(k), run = GS.run; let ph = B.phase;
  if (run.ended && !run.success) return [ph, "victory", lp("victory"), "", ""]; if (B.state === "idle") return [0, "idle", lp("idle"), "", ""]; if (B.state === "intro") return [0, "intro", pr("intro", B.t / 1.6), "", ""];
  const sh = (R.t - boss.shift) / 1.2; if (sh >= 0 && sh < 1) return [ph, "shift", pr("shift", sh), "", ""];
  const A = B.atk; if (A) { if (A.stage === "warn") return [ph, "warn", pr("warn", A.t / A.warn), A.base, A.type]; const d = B.def.attacks[A.base].active; if (A.stage === "active") return [ph, "act", LOOP[A.type] ? floor(A.t * 12) % n("act") : pr("act", A.t / d * 0.6), A.base, A.type]; if (A.t < 0.16 && !LOOP[A.type]) return [ph, "act", pr("act", 0.6 + A.t / 0.16 * 0.4), A.base, A.type]; return [ph, "rec", pr("rec", A.t / A.recover), A.base, A.type]; }
  const h = (R.t - m.hit) / 0.18; if (h >= 0 && h < 1 && R.t - boss.hit > 0.5) return [ph, "hit", pr("hit", h), "", ""]; if (h >= 1) boss.hit = m.hit > boss.hit + 0.5 ? m.hit : boss.hit;
  if ((R.t - m.turn) / 0.18 < 1 && R.t > m.turn) return [ph, "turn", pr("turn", (R.t - m.turn) / 0.18), "", ""]; if (m.mv > 10) return [ph, "walk", floor(m.d / 5) % n("walk"), "", ""]; if (ph === 2 && E.hp < E.maxHp * 0.1) return [ph, "stagger", lp("stagger"), "", ""]; return [ph, "idle", lp("idle"), "", ""];
}
const flipBlit = (s, x, y, flip, img, a = 1) => { const c = R.c, k = R.k, o = c.globalAlpha; c.globalAlpha = o * a; if (!flip) bl(s, x, y, img); else { const X = Math.round(x * k) / k, Y = Math.round(y * k) / k; c.save(); c.translate(X, Y); c.scale(-1, 1); c.drawImage(img || s.img, -s.ax, -s.ay); c.restore(); } c.globalAlpha = o; };
export function drawBoss(E) {
  const B = GS.run.boss; if (!B) return; const m = M(E); track(E, m); if (E.dead || B.state === "dead") return; if (B.phase !== boss.ph) { boss.ph = B.phase; boss.shift = R.t; }
  const [ph, st, f, atk, type] = bossState(B, E, m), flip = E.face < 0; let s = get("b", [E.sh, ph, st, f, atk, type, 1], !boss.last); if (s) boss.last = s; else s = boss.last; if (!s) return; let x = E.x, y = E.y, img = null; const inv = E.invuln > 0 && B.state === "fight";
  const sh = (R.t - boss.shift) / 1.2, shifting = sh >= 0 && sh < 1; if (shifting) x += R.calm ? 0 : (floor(R.t * 36) & 1 ? 1.4 : -1.4) * (1 - sh); if (B.state === "intro" && B.t < 0.5) y -= (1 - B.t / 0.5) ** 2 * 150;
  shadow(E.x, E.y - 2, Math.min(52, s.w * 0.36), 11, B.state === "intro" ? clamp(B.t * 2, 0.2, 1) : 1); if (E.flash > 0) img = s.flash; else if (shifting && floor(R.t * 14) & 1) img = s.tinted("#ffd890", 0.55); else if (E.slowT > 0) img = s.tinted("#8fdcff", 0.22); else if (B.atk && B.atk.stage === "warn" && B.atk.warn - B.atk.t < 0.18 && floor(R.t * 26) & 1) img = s.tinted("#ffffff", 0.35);
  if (B.atk && B.atk.type === "dash" && B.atk.stage === "active" && !R.low) for (let i = 3; i > 0; i--) { const q = clamp(B.atk.t / B.def.attacks[B.atk.base].active - i * 0.09, 0, 1), A = B.atk; flipBlit(s, A.sx + (A.tx - A.sx) * q, A.sy + (A.ty - A.sy) * q, flip, s.tinted("#ffb060", 0.6), 0.34 - i * 0.07); }
  flipBlit(s, x, y, flip, img); if (!R.low) for (const g of s.glows) light(x + (flip ? -g[0] : g[0]), y + g[1], g[2], g[3], g[4]);
  if (inv) bl(domeSprite("boss", 54, floor(R.t * 12)), E.x, E.y - 42); if (E.burn) { bl(flameSprite("fire", 20, floor(R.t * 12)), x - 18, y - 30); bl(flameSprite("fire", 24, floor(R.t * 12) + 3), x + 16, y - 44); } if (E.poison && floor(R.t * 6) % 2) { R.c.fillStyle = "#b8f05a"; R.c.fillRect(x - 20, y - 50, 3, 3); R.c.fillRect(x + 14, y - 66, 3, 3); } if (E.slowT > 0) blA(iceShell(30, 30), x, y + 2, 0.9);
}
/** Boss defeat, longer and louder for the final boss: chain blasts, light shafts, shockwaves, flash and confetti. */
export function bossDefeat(E, final) {
  const x = E.x, y = E.y, sh = E.sh, flip = E.face < 0, D = final ? 3.4 : 2.3, ph = 2; boss.dead = { x, y, t: R.t, final, D };
  add({ x, y, dur: D, z: y, keep: 1, draw(c, u, e) { const s = get("b", [sh, ph, "defeat", clamp(floor(u * 16), 0, 15), "", "", 1], u < 0.02); if (s) e.last = s; if (!e.last) return; const j = R.calm ? 0 : u < 0.7 ? (floor(R.t * 40) & 1 ? 1 : -1) * (1 - u) * 1.6 : 0; shadow(x, y - 2, 46 * (1 - u * 0.5), 10, 1 - u); flipBlit(e.last, x + j, y, flip, !R.calm && u < 0.5 && floor(R.t * 12) & 1 ? e.last.tinted("#fff0c0", 0.5) : null, u > 0.86 ? (1 - u) / 0.14 : 1); } });
  if (!R.low) add({ x, y, dur: D * 0.62, d: D * 0.22, z: y + 2, keep: 1, draw(c, u) { const g = R.A.c, n = final ? 11 : 7, cy = y - 46, on = Math.ceil(n * Math.min(1, u * 1.5)), a = u > 0.8 ? (1 - u) / 0.2 : 1; for (let i = 0; i < on; i++) { const t = i * 2.4 + (R.calm ? 0 : R.t * 0.35 * (i & 1 ? 1 : -1)), L = (final ? 210 : 120) * Math.min(1, u * 2.2), w = 0.07 + (i % 3) * 0.025; g.fillStyle = rgba(i & 1 ? "#fff4c8" : final ? "#ff9a5a" : "#ffd23f", 0.34 * a); g.beginPath(); g.moveTo(x, cy); g.lineTo(x + cos(t - w) * L, cy + sin(t - w) * L); g.lineTo(x + cos(t + w) * L, cy + sin(t + w) * L); g.fill(); } light(x, cy, final ? 120 : 80, "#fff0c0", 0.8 * u * a); } });
  const N = R.low ? 8 : final ? 30 : 15; for (let i = 0; i < N; i++) add({ x: x + (vr() - 0.5) * 96, y: y - 10 - vr() * 94, dur: 0.5, n: 7, d: (i / N) * D * 0.72 + vr() * 0.06, z: y + 3, sprite: (k) => blastSprite(["lava", "spice", "oven"][i % 3], 16 + (i % 3) * 6, k) });
  for (let w = 0; w < (final ? 5 : 2); w++) add({ x, y: y - 40, dur: 0.8, d: D * (0.3 + w * 0.14), z: null, keep: 1, draw(c, u) { const g = R.A.c, r = 20 + u * 190; g.strokeStyle = `rgba(255,236,170,${(1 - u) * 0.9})`; g.lineWidth = 6 * (1 - u) + 1; g.beginPath(); g.arc(x, y - 40, r, 0, 6.3); g.stroke(); light(x, y - 40, 110, "#ffd890", (1 - u) * 0.8); } });
  add({ x, y, dur: 0.45, d: D * 0.84, z: null, hud: 1, keep: 1, draw(c, u) { c.fillStyle = `rgba(255,246,214,${(R.calm ? 0.25 : final ? 0.85 : 0.45) * (1 - u) ** 2})`; c.fillRect(0, 0, R.w, R.h); } });
  add({ x, y, d: D * 0.84, dur: 0.05, z: -1e9, draw() { if (this.k) return; this.k = 1; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; add({ x: x + cos(a) * 16, y: y - 8 + sin(a) * 8, vx: cos(a) * 130, vy: sin(a) * 62, dur: 0.75, n: 6, z: y + 4, sprite: (f) => puffSprite(i & 1 ? "#fff0d0" : "#e8b070", 12, f) }); } } });
  const PAPER = ["#ffd23f", "#ff6a4a", "#5fd8b4", "#6ab8ff", "#ff8ac4"], M = R.low ? 14 : final ? 34 : 30;
  for (let i = 0; i < M; i++) { const o = (vr() * 9) | 0; add({ x: x + (vr() - 0.5) * 30, y: y - 50, vx: (vr() - 0.5) * 260, vy: -140 - vr() * 220, g: 430, dur: 1.7, d: D * 0.8 + vr() * 0.3, z: null, n: 1, sprite: () => chip(PAPER[i % 5], floor(R.t * 12 + o)) }); }
  if (final) for (let i = 0; i < (R.low ? 14 : 80); i++) { const o = (vr() * 9) | 0, sx = vr() * 360, sp = 70 + vr() * 70, ph0 = vr() * 6.3; add({ x: 0, y: 0, dur: 5.2, d: D * 0.85 + vr() * 1.4, z: null, hud: 1, draw(c, u, e) { const Y = Math.round(-10 + e.t * sp * 1.6); if (Y > R.h + 10) { e.t = e.dur; return; } const X = Math.round(sx + sin(e.t * 2.4 + ph0) * 14), f = R.calm ? 0 : floor(R.t * 9 + o) & 3, w = [7, 5, 2, 5][f], h = [4, 5, 6, 5][f], C = PAPER[i % 5]; c.fillStyle = "rgba(24,14,34,.55)"; c.fillRect(X + 1, Y + 1, w, h); c.fillStyle = C; c.fillRect(X, Y, w, h); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(X, Y, w, 1); } }); }
}
/* ------------------------------------------------ courier ------------------------------------------------ */
export const rider = { st: "idle", t0: 0, dist: 0, x: 0, y: 0, dir: 1, atk: -9, hurt: -9, picked: false, hp: 0, one: null, oneT: -9, last: null, fl: 0, mv: 0 };
export function resetRider() { Object.assign(rider, { st: "idle", t0: R.t, dist: 0, atk: -9, hurt: -9, picked: false, hp: 0, one: null, oneT: -9, last: null, fl: 0, mv: 0 }); }
export const playOnce = (st) => { rider.one = st; rider.oneT = R.t; };
export const pkgStage = (p, run) => (run.picked ? (p.pkgHp / p.pkgMax > 0.85 ? 0 : p.pkgHp / p.pkgMax > 0.55 ? 1 : p.pkgHp / p.pkgMax > 0.25 ? 2 : 3) : -1);
const LEFT = { 0: 3, 3: 1, 1: 2, 2: 0 };
function rideState(p, run) {
  const r = rider, n = (k) => COURIER_STATES[k][0], fp = (k) => COURIER_STATES[k][1], v = Math.hypot(p.vx, p.vy), one = (k, t0) => { const f = floor((R.t - t0) * fp(k)); return f < n(k) ? [k, f] : null; }, lp = (k) => [k, floor(R.t * fp(k)) % n(k)];
  if (run.ended) return run.success ? lp("success") : ["defeat", clamp(floor((1.5 - Math.max(0, run.endT)) * 7), 0, n("defeat") - 1)]; if (run.state === "revive") return ["defeat", 3];
  if (p.flash > 0 && r.fl <= 0) r.hurt = R.t; r.fl = p.flash; const h = one("hurt", r.hurt); if (h) return h; if (r.one && v < 45) { const o = one(r.one, r.oneT); if (o) return o; r.one = null; }
  if (p.dir !== r.dir) { r.turn = LEFT[r.dir] === p.dir ? "turnL" : "turnR"; r.turnT = R.t; r.dir = p.dir; } const kb = Math.hypot(p.kbx, p.kby);
  if (kb > 55 || (p.onSpill && v > 34)) { const k = r.st === "skid" ? r.t0 : ((r.st = "skid"), (r.t0 = R.t)); return ["skid", floor((R.t - k) * 16) % n("skid")]; }
  if (p.moving || v > 26) { if (r.st !== "ride") { r.st = "ride"; r.t0 = R.t; } if (!p.moving && v > 26) return ["brake", clamp(floor((R.t - (r.bT ??= R.t)) * 12), 0, n("brake") - 1)]; r.bT = undefined; const s = one("start", r.t0); if (s) return s; const tn = r.turn && one(r.turn, r.turnT); if (tn) return tn; const fast = run.turboT > 0 || run.cpBoostT > 0 || v > 104; return [fast ? "fast" : "ride", floor(r.dist / 5) % n("ride")]; }
  r.bT = undefined; r.st = "idle"; return p.hp / p.maxHp < 0.25 && run.picked ? lp("critical") : lp("idle");
}
export function drawCourier() {
  const p = GS.player, run = GS.run, r = rider, skin = Save.data.cosmetics.selected, d = Math.hypot(p.x - r.x, p.y - r.y); if (d < 40) r.dist += d; r.x = p.x; r.y = p.y; const [st, f] = rideState(p, run); if (p.shootT > 0.1 && R.t - r.atk > 0.02) r.atk = R.t; const ak = R.t - r.atk, atk = ak < 0.09 ? 2 : ak < 0.2 ? 3 : p.target && run.picked && run.state === "play" ? 1 : 0, pk = pkgStage(p, run), dead = run.ended && !run.success;
  let s = get("c", [skin, p.dir, st, f, run.ended ? 0 : atk, pk], !r.last); if (s) r.last = s; else s = r.last; let y = p.y, a = 1, img = null; if (run.ended && run.success) y -= Math.abs(sin(R.t * 9)) * 6;
  const slow = p.slowed || p.floorHaz === "mud"; shadow(p.x, p.y, 15, 5.4, run.ended && run.success ? 0.7 : 1); if (p.flash > 0) img = s.flash; else if (p.poisonT > 0) img = s.tinted("#8ae03a", 0.2); else if (slow) img = s.tinted("#c8b088", 0.16); if (p.inv > 0 && p.flash <= 0 && !dead) a = R.calm ? 0.75 : floor(R.now * 16) & 1 ? 0.45 : 1;
  if (!dead) { light(p.x, p.y - 12, 46, "#ffe6b0", 0.2); const fx = [0, 0, -1, 1][p.dir], fy = [1, -1, 0, 0][p.dir]; light(p.x + fx * 34, p.y - 6 + fy * 30, 40, "#fff0c0", 0.26); }
  blA(s, p.x, y, a, img); if (!R.low) for (const g of s.glows) light(p.x + g[0], y + g[1], g[2], g[3], g[4]); if (p.pkgFlash > 0 && run.picked && floor(R.now * 20) & 1) blA(s, p.x, y, 0.5, s.tinted("#ff9a2e", 0.8));
  if (slow) for (let i = -1; i < 2; i++) { R.c.fillStyle = "rgba(238,224,196,.85)"; R.c.fillRect(Math.round(p.x + i * 9 - 2), Math.round(p.y + (i & 1)), 4, 2); }
  if (p.shield) blL(domeSprite(run.mods.guardian ? "guard" : "shield", 27, floor(R.t * 10)), p.x, p.y - 17); if (run.boss && run.success && floor(R.t * 3) & 1) bl(heartBit(floor(R.t * 6)), p.x + 16, p.y - 44);
}
export { M as memOf, track, ENEMIES };
