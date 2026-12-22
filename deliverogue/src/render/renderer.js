/*
 * Frame composition for the play field and the menu diorama. The renderer only reads game state; everything it adds
 * (animation clocks, effects, random numbers) lives in its own modules.
 */
import { R, initCore, pickK, screenSpace, worldSpace, bl, blA, blS, light, flushLights, vr, rgba, hexOf, shadow } from "./core.js";
import { T } from "./text.js";
import { FX, add, clearFx, tickFx, drawFx, sortFx, airFx } from "./fxlist.js";
import { warm, work, enemyList, bossList, courierList, dropQueue, tuneCache } from "./forge.js";
import { drawEnemy, eliteIntro, memOf, track, bury, boss, resetBoss, drawBoss, bossDefeat, rider, resetRider, playOnce, drawCourier, topOf } from "./actors.js";
import { drawGround, warmChunks, sortStatics, ambience, drops, gates, stations, arenaMood } from "./map.js";
import { hazards, projectiles, enemyWarn, bossAttack, reticle, guide, cracks } from "./combat.js";
import { panel } from "./hudkit.js";
import { drawControls, drawHud, drawEdges, drawEnding } from "./hud.js";
import { resetGhosts } from "./hudkit.js";
import { drawMenu } from "./menu.js";
import { hitSprite, puffSprite, skillIcon, uiIcon, pkgIcon, eruptSprite, blastSprite, headshot, ELEM } from "../art/index.js";
import { Bus, GS, View } from "../core/state.js";
import { Save } from "../core/save.js";
import { SKILLS } from "../data/skills.js";
import { ENEMIES } from "../data/enemies.js";
import { txt } from "../core/i18n.js";
import { CHAPTERS } from "../data/chapters.js";
const TAU = Math.PI * 2, floor = Math.floor, sin = Math.sin, cos = Math.cos;
let run = null, lastT = 0, lastNow = 0, warmQ = [], wf = 0; const S = { drops: 0, hp: 0, picked: false, bossSt: "", ph: 0, evos: 0 };
/* ------------------------------------------------ run lifecycle ------------------------------------------------ */
function begin(r) {
  run = r; clearFx(); look = 0; resetBoss(); resetRider(); resetGhosts(); dropQueue(); tuneCache(); S.drops = 0; S.hp = GS.player.hp; S.picked = r.picked; S.bossSt = r.boss ? r.boss.state : ""; S.ph = 0; lastT = GS.t; rider.x = GS.player.x; rider.y = GS.player.y; rider.dir = GS.player.dir;
  const skin = Save.data.cosmetics.selected, seen = new Set(); warmQ = []; warm(courierList(skin, -1)); warm(courierList(skin, 0));
  for (const E of GS.enemies.slice().sort((a, b) => b.y - a.y)) if (!E.boss && !seen.has(E.sh)) { seen.add(E.sh); warmQ.push(() => warm(enemyList(E.sh))); }
  if (r.boss) for (const ph of [0, 1, 2]) warmQ.push(() => warm(bossList(r.boss.e.sh, ph, attacksOf(r.boss, ph), ph === 0 || ph === 2)));
}
export const attacksOf = (B, ph) => { const o = new Map(), D = B.def; for (const id of (D.pools ? D.pools[ph] || [] : Object.keys(D.attacks)).flatMap((q) => String(q).split("+"))) { const b = D.attacks[id] ? id : id.replace(/\d+$/, ""); if (D.attacks[b]) o.set(b, D.attacks[b].type); } if (!o.size) for (const k in D.attacks) o.set(k, D.attacks[k].type); return [...o]; };
/* ------------------------------------------------ event watchers ------------------------------------------------ */
function burstRing(x, y, col, r, n = 10, dur = 0.5) { add({ x, y, dur, z: null, draw(c, u) { const g = R.A.c, q = r * (0.25 + 0.75 * Math.sqrt(u)); g.strokeStyle = rgba(col, 1 - u); g.lineWidth = 4 * (1 - u) + 1; g.beginPath(); g.ellipse(x, y, q, q * 0.72, 0, 0, TAU); g.stroke(); g.fillStyle = rgba("#ffffff", 1 - u); for (let i = 0; i < n; i++) { const a = i / n * TAU + r; g.fillRect(Math.round(x + cos(a) * q * 1.12), Math.round(y + sin(a) * q * 0.8), 2, 2); } light(x, y, r, col, (1 - u) * 0.7); } }); }
const elemOf = () => { const e = run.mods.elem; return e && ELEM[e] ? e : "none"; };
function onHit(E, m) { m.sh = 0; const h = E.boss ? 52 : topOf(E.sh) * 0.5, p = GS.player, a = Math.atan2(p.y - E.y, p.x - E.x), k = E.half * 0.6; add({ x: E.x + cos(a) * k + (vr() - 0.5) * 5, y: E.y - h + sin(a) * k * 0.4 + (vr() - 0.5) * 6, dur: 0.24, n: 6, z: null, sprite: (f) => hitSprite(elemOf(), f) }); }
function watch() {
  const p = GS.player, W = GS.world; for (const E of GS.enemies) { if (E.boss) continue; const m = memOf(E); track(E, m); if (E.dead) { if (!m.dead) bury(E); continue; } if (m.sh) onHit(E, m); if (E.d.elite && E.active && !m.intro) { m.intro = 1; if (Math.abs(E.y - p.y) < 420) eliteIntro(E); } }
  if (run.picked && !S.picked) { playOnce("pickup"); rider.last = null; const skin = Save.data.cosmetics.selected; warm(courierList(skin, 0)); burstRing(p.x, p.y - 14, "#ffd23f", 46, 14); add({ x: p.x, y: p.y - 46, dur: 1, z: null, draw(c, u) { const k = Math.min(1, u * 5); blS(pkgIcon(run.pkg.id, 0, 32), p.x, p.y - 34 - 18 * Math.sqrt(u), k > 0.9 ? 1 : k); if (!R.low) light(p.x, p.y - 44, 40, "#ffe08a", (1 - u) * 0.8); } }); } S.picked = run.picked;
  if (run.stats.drops > S.drops) { S.drops = run.stats.drops; playOnce("success"); burstRing(p.x, p.y - 12, "#5fe8b8", 56, 16, 0.6); for (let i = 0; i < 8; i++) coin(p.x, p.y - 20, i); }
  if (p.hp > S.hp + 4) { playOnce("heal"); for (let i = 0; i < 7; i++) add({ x: p.x + (vr() - 0.5) * 30, y: p.y - vr() * 24, vy: -26, dur: 0.7, d: i * 0.05, z: null, draw(c, u, e) { c.globalAlpha = 1 - u; const X = Math.round(e.x), Y = Math.round(e.y); c.fillStyle = "#14503c"; c.fillRect(X - 3, Y - 1, 7, 3); c.fillRect(X - 1, Y - 3, 3, 7); c.fillStyle = "#8affc8"; c.fillRect(X - 2, Y, 5, 1); c.fillRect(X, Y - 2, 1, 5); c.globalAlpha = 1; } }); } S.hp = p.hp;
  const B = run.boss; if (B) { const m = memOf(B.e); if (m.sh) onHit(B.e, m); if (B.state !== S.bossSt) { if (B.state === "intro") { boss.last = null; bossEntrance(B); } if (B.state === "dead") { bossDefeat(B.e, W.ch.ep === "TAC"); victoryBanner(B, W.ch.ep === "TAC"); } S.bossSt = B.state; } if (B.phase !== S.ph) { S.ph = B.phase; phaseShift(B); } }
}
function coin(x, y, i) { add({ x, y, vx: (vr() - 0.5) * 150, vy: -120 - vr() * 90, g: 420, dur: 0.8, z: null, draw(c, u, e) { const w = [5, 3, 1, 3][floor(R.now * 14 + i) & 3], X = Math.round(e.x - w / 2), Y = Math.round(e.y); c.fillStyle = "#7a4210"; c.fillRect(X - 1, Y - 1, w + 2, 7); c.fillStyle = "#ffd23f"; c.fillRect(X, Y, w, 5); c.fillStyle = "#fff4b8"; c.fillRect(X, Y, 1, 3); } }); }
function bossEntrance(B) {
  const E = B.e, final = GS.world.ch.ep === "TAC"; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; add({ x: E.x + cos(a) * 20, y: E.y + sin(a) * 9, vx: cos(a) * 110, vy: sin(a) * 50, dur: 0.7, d: 0.5, n: 6, z: E.y - 3, sprite: (f) => puffSprite("#e8dcc8", 11, f) }); } add({ x: E.x, y: E.y, d: 0.5, dur: 0.05, z: -1e9, draw() { if (!this.k) { this.k = 1; cracks(E.x, E.y, 60); } } });
  add({ x: 0, y: 0, dur: 1.6, z: null, hud: 1, draw(c, u) { const k = u < 0.14 ? u / 0.14 : u > 0.86 ? (1 - u) / 0.14 : 1, y = Math.round(R.h * 0.6), h = final ? 62 : 52, w = Math.round(R.w * k); c.fillStyle = "rgba(12,8,30,.86)"; c.fillRect(Math.round((R.w - w) / 2), y - h / 2, w, h); c.fillStyle = final ? "#ff4a7a" : "#ffb52e"; c.fillRect(Math.round((R.w - w) / 2), y - h / 2, w, 2); c.fillRect(Math.round((R.w - w) / 2), y + h / 2 - 2, w, 2); for (let i = 0; i < 30; i++) { c.fillStyle = i & 1 ? "#1a1430" : final ? "#ff4a7a" : "#ffb52e"; const x = (i * 14 + R.now * 40) % 420 - 30; c.fillRect(Math.round(x), y - h / 2 + 4, 7, 3); c.fillRect(Math.round(R.w - x), y + h / 2 - 7, 7, 3); } if (k >= 1) { T(txt("bossIncoming") === "bossIncoming" ? "BOSS" : txt("bossIncoming"), R.w / 2, y - 13, 10, "#ff8a6a", { out: null }); T(E.d.name.toUpperCase(), R.w / 2, y + 6, E.d.name.length > 19 ? 15 : 20, "#fff0c0", { c2: "#ffb52e", out: "#4a1420", sh: 1 }); } } });
}
/** Boss beaten: gold ribbon with the framed portrait. After the final boss all ten rivals line up, each one checked off. */
let rivals = null; const BOSS_IDS = () => rivals || (rivals = CHAPTERS.filter((c) => c.boss).map((c) => ENEMIES[c.boss].short));
function victoryBanner(B, final) {
  const E = B.e, [big, small = ""] = txt("bossDefeated").split(/(?<=!)\s*/), D = final ? 4.4 : 2.2; add({ x: 0, y: 0, dur: D, d: final ? 1.9 : 0.35, z: null, hud: 1, keep: 1, draw(c, u, e) {
    const o = Math.min(1, (D - e.t) * 5), k = Math.min(1, e.t * 5, o), y = final ? 172 : 150, h = final ? 92 : 46, w = Math.round((R.w + 12) * k), X = Math.round((R.w - w) / 2); if (w < 24) return; panel(X, y - h / 2, w, h, final ? "red" : "dark", { r: 2, th: 3 }); if (k < 1) return;
    if (!final) { const f = headshot(E.sh, 36, 2); panel(20, y - 21, 42, 42, "gold", { r: 3 }); bl(f, 41, y + 18); bl(uiIcon("check", 20), 58, y + 14); T(big, 76, y - 8, 20, "#fff4c8", { a: 0, c2: "#ffc23a", out: "#4a1420", sh: 1 }); T(small, 76, y + 11, 10, "#bff0d8", { a: 0 }); return; }
    T(big, R.w / 2, y - 26, 30, "#fff4c8", { c2: "#ffc23a", out: "#4a1020", sh: 1 }); T(small, R.w / 2, y + 36, 10, "#ffe0b0"); BOSS_ROW(c, y, e.t);
  } });
}
const BOSS_ROW = (c, y, t) => { for (let i = 0; i < 10; i++) { const q = t - 0.5 - i * 0.13; if (q < 0) break; const x = 27 + i * 34, up = q < 0.12 ? -4 : 0; panel(x - 15, y - 9 + up, 30, 30, i === 9 ? "gold" : "dark", { r: 2 }); bl(headshot(BOSS_IDS()[i], 26, 2), x, y + 19 + up); if (q > 0.3) bl(uiIcon("check", 14), x + 9, y + 17); } };
function phaseShift(B) { const E = B.e, c = ["#ffb52e", "#ff8a2e", "#ff4a6a"][B.phase]; for (let i = 0; i < 3; i++) add({ x: E.x, y: E.y, dur: 0.7, d: i * 0.16, z: null, draw(q, u) { const g = R.A.c; g.strokeStyle = rgba(c, 1 - u); g.lineWidth = 7 * (1 - u) + 1; g.beginPath(); g.ellipse(E.x, E.y - 30, 20 + u * 130, 16 + u * 100, 0, 0, TAU); g.stroke(); light(E.x, E.y - 34, 120, c, (1 - u) * 0.8); } }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; add({ x: E.x + cos(a) * 34, y: E.y - 20 + sin(a) * 26, dur: 0.5, d: 0.1 + vr() * 0.4, n: 7, z: E.y + 4, sprite: (f) => blastSprite("lava", 15, f) }); } cracks(E.x, E.y, 80); }
/** Every skill and evolution pick is acknowledged over the courier with its own icon, colour and burst. */
function onSkill(e) { if (!GS.player || !run) return; const s = SKILLS[e.id], evo = e.kind === "evo" || !s, col = evo ? "#ff8ae0" : { attack: "#ff8a4a", defense: "#6ab8ff", move: "#5fe8c8", mobility: "#5fe8c8", delivery: "#ffd23f", element: "#b88aff" }[s.cat] || "#ffd23f"; add({ x: 0, y: 0, dur: evo ? 1.5 : 1.1, z: null, draw(c, u) { const p = GS.player, y = p.y - 44 - 22 * Math.min(1, u * 3), k = Math.min(1, u * 6); if (evo) { const g = R.A.c; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + R.t * 1.5; g.fillStyle = rgba(i & 1 ? "#ffffff" : col, (1 - u) * 0.5); g.beginPath(); g.moveTo(p.x, y); g.lineTo(p.x + cos(a) * 60, y + sin(a) * 60); g.lineTo(p.x + cos(a + 0.2) * 60, y + sin(a + 0.2) * 60); g.fill(); } } light(p.x, y, evo ? 70 : 44, col, 1 - u); c.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1; blS(skillIcon(e.id, s ? s.cat : "evo", evo ? "V" : s.rarity, 32), p.x, y, k); c.globalAlpha = 1; } }); burstRing(GS.player.x, GS.player.y - 14, col, evo ? 70 : 48, evo ? 18 : 12, 0.6); }
/* ------------------------------------------------ gameplay particles and floating text ------------------------------------------------ */
function particles() {
  const y0 = R.camY - 30, y1 = R.camY + R.h + 30; for (const e of GS.parts) { if (e.y < y0 || e.y > y1) continue; const u = Math.max(0, e.life / e.max); if (e.kind === "ring") { const r = e.size * (1.15 - u * 0.7), A = R.A.at(e.y, r + 6); A.strokeStyle = rgba(hexOf(e.color), u); A.lineWidth = 3 * u + 1; A.beginPath(); A.arc(e.x, e.y, Math.max(1, r), 0, TAU); A.stroke(); if (!R.low) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + e.size; A.fillStyle = rgba("#ffffff", u); A.fillRect(Math.round(e.x + cos(a) * r), Math.round(e.y + sin(a) * r), 2, 2); } continue; }
    if (e.kind === "steam") { blA(puffSprite(hexOf(e.color), Math.max(3, Math.round(e.size)), Math.min(5, floor((1 - u) * 6))), e.x, e.y, u * 0.85); continue; } const s = Math.max(1, Math.round(e.size * (0.5 + u * 0.6))), X = Math.round(e.x - s / 2), Y = Math.round(e.y - s / 2), c = R.c; c.globalAlpha = Math.min(1, u * 1.8); if (s > 2) { c.fillStyle = "rgba(26,14,30,.8)"; c.fillRect(X - 1, Y - 1, s + 2, s + 2); } c.fillStyle = e.color; c.fillRect(X, Y, s, s); if (s > 2) { c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(X, Y, 1, 1); } c.globalAlpha = 1; }
}
function floats() { const won = run.boss && run.boss.state === "dead" ? txt("bossDefeated") : null; for (const f of GS.floats) { if (f.text === won) continue; const u = f.life / f.max, age = f.max - f.life, big = f.size >= 12, sz = f.size >= 15 ? 15 : big ? (age < 0.12 ? 20 : 15) : 10, w = Math.min(1, u * 2.2); if (f.icon === "pkg") blA(pkgIcon(run.pkg.id, 1, 18), f.x - 16, f.y + 1, w); T(f.text, f.x, f.y, big && f.text.length > 14 ? 10 : sz, hexOf(f.color), { al: w, out: "#1a1030", sh: big ? 1 : 0, c2: big ? "#fff0c8" : undefined }); } }
/* ------------------------------------------------ frame ------------------------------------------------ */
function game() {
  const W = GS.world, cam = GS.cam, p = GS.player; let edge = cam.ox || cam.oy || R.camY < 24 || R.camY + R.h > W.rows * 24 - 24; if (run !== GS.run) { begin(GS.run); edge = true; } const c = R.c; screenSpace(); if (edge) { c.fillStyle = "#14122a"; c.fillRect(0, 0, R.w, R.h); } worldSpace(lookAhead(cam, p), R.calm ? 0 : cam.ox, R.calm ? 0 : cam.oy); watch(); tickFx(R.dt);
  if (warmQ.length && wf++ % 8 === 0) warmQ.shift()(); if (run.state === "play") warmChunks(W, R.camY, 2, 2.5); else warmChunks(W, R.camY, 3, 9);
  drawGround(W, R.camY); arenaMood(run, W); drops(); const L = []; hazards(L); for (const E of GS.enemies) if (!E.boss && !E.dead) enemyWarn(E, memOf(E)); if (run.boss) bossAttack(L); stations(L); gates(L); sortStatics(L); sortFx(L);
  const y0 = R.camY - 80, y1 = R.camY + R.h + 80; for (const E of GS.enemies) { if (E.boss) { if (run.boss && run.boss.state !== "dead") L.push({ y: E.y, f: () => drawBoss(E) }); } else if (!E.dead && E.y > y0 && E.y < y1) L.push({ y: E.y, f: () => drawEnemy(E) }); } L.push({ y: p.y, f: drawCourier }); aura(L);
  R.G.flush(); L.sort((a, b) => a.y - b.y); for (const e of L) e.fx ? drawFx(e.fx) : e.f(); projectiles(); ambience(W.ch.ep); particles(); for (const e of FX) if (e.z == null && !e.hud) drawFx(e); R.A.flush(); flushLights(); if (R.bare) floats(); else { if (run.picked) reticle(heldFire()); guide(); floats(); }
  screenSpace(); if (!R.bare) drawEdges(); for (const e of FX) if (e.hud) drawFx(e); if (!R.bare) { drawControls(); drawHud(); if (run.state === "ending") drawEnding(); } R.lights.length = 0;
}
import { Input } from "../core/input.js";
/** Presentation-only look-ahead: keeps tall bosses clear of the HUD on short screens. Never written back to the game camera. */
let look = 0;
const hintBox = typeof document === "undefined" ? null : document.getElementById("hint");
function lookAhead(cam, p) { const B = run.boss; let t = 0; if (B && B.state !== "idle" && run.state !== "ending") { const top = B.e.y - topOf(B.e.sh, B.phase) - 4, need = cam.y + (R.bare ? 30 : hintBox && hintBox.classList.contains("show") ? 166 : 128) - top; if (B.e.y > cam.y - 60) t = Math.max(0, Math.min(need, R.h - (R.bare ? 40 : 190) - (p.y - cam.y), cam.y)); } look += (t - look) * Math.min(1, R.dt * 4); if (Math.abs(look) < 0.3 && !t) look = 0; return cam.y - look; }
const heldFire = () => (Input.fireHeld() ? 1 : 0);
/** Persistent look of defensive / movement / economy evolutions around the courier. */
const AURA = { fortress: ["#6ab8ff", "plate"], guardian: ["#ffd880", "plate"] };
function aura(L) {
  const p = GS.player; if (R.low || run.ended) return; const D = run.evos.filter((e) => !["atomic_payment", "infinity_receipt", "card_barrage", "payment_storm", "titan_breaker", "perfect_transaction", "chain_reaction", "thunder_network", "absolute_zero", "glacial_impact", "inferno_receipt", "wildfire", "pandemic_payment", "acid_transaction"].includes(e)); void AURA;
  D.forEach((id, k) => { const n = 3, r = 22 + k * 4; for (let i = 0; i < n; i++) { const a = R.t * (1.6 + k * 0.4) * (k & 1 ? -1 : 1) + i / n * TAU, x = p.x + cos(a) * r, y = p.y - 8 + sin(a) * r * 0.42; L.push({ y: p.y + sin(a) * r * 0.42, f: () => { bl(skillIcon(id, "evo", "V", 12), x, y - 6); light(x, y - 6, 10, "#ff8ae0", 0.4); } }); } });
}
export const Renderer = {
  init(cv) { initCore(cv); Bus.on("SKILL_PICKED", onSkill); },
  /** called by the shell on resize: exact integer backing store */
  resize() { R.low = !!View.low; R.k = pickK(View.scale, Math.min(3, window.devicePixelRatio || 1), R.low); R.h = View.h; R.w = View.w; R.cv.width = R.w * R.k; R.cv.height = R.h * R.k; tuneCache(); },
  frame(isGame) {
    const n = performance.now() / 1000; R.now = n; R.low = !!View.low; try { R.calm = !!Save.data.settings.reducedMotion; } catch { R.calm = false; } R.t = GS.t; R.dt = Math.max(0, Math.min(0.1, GS.t - lastT)); lastT = GS.t; work(4);
    if (isGame && GS.run && GS.world) game(); else { run = null; drawMenu(Math.min(0.1, n - lastNow)); } lastNow = n;
  },
};
void eruptSprite; void uiIcon; void headshot; void ENEMIES; void shadow; void airFx;
