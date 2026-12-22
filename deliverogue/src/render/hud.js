/* HUD, joystick, fire button and end-of-run overlays. Layout values match the DOM hints around them. */
import { R, bl, blA, screenSpace, light } from "./core.js";
import { T, fit, textW } from "./text.js";
import { hpBar, panel } from "./hudkit.js";
import { joyBase, joyKnob, fireButton, medallion, phaseGem, lcd, edgeFrame, emblem, uiIcon, pkgIcon, skillIcon, headshot } from "../art/index.js";
import { GS, View } from "../core/state.js";
import { Input } from "../core/input.js";
import { Save } from "../core/save.js";
import { OrderMeter } from "../core/order-meter.js";
import { Nav } from "../core/nav.js";
import { SKILLS } from "../data/skills.js";
import { txt } from "../core/i18n.js";
import { Pi } from "../core/skills.js";
import { pkgStage } from "./actors.js";
const floor = Math.floor, sin = Math.sin, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mmss = (t) => { t = Math.max(0, t); const s = floor(t % 60); return floor(t / 60) + ":" + (s < 10 ? "0" : "") + s; };
const st = { hp: 1, lvl: 0, lvlT: -9 };
export function drawControls() {
  const run = GS.run; if (run.state !== "play") return; const c = R.c, J = Input.joy, C = Input.center(), rr = Input.R, op = Input.opacity; let kx = C.x, ky = C.y; if (J.active) { const dx = J.kx - C.x, dy = J.ky - C.y, d = Math.hypot(dx, dy), k = d > rr ? rr / d : 1; kx += dx * k; ky += dy * k; }
  c.globalAlpha = op * (J.active ? 1 : 0.86); bl(joyBase(rr, J.active), C.x, C.y); bl(joyKnob(J.active), kx, ky); if (!J.active && (!run.picked || run.time < 5)) T("SÜRÜKLE", C.x, C.y + rr + 17, 10, "#dfe8ff", { al: 0.9 });
  const F = Input.fireCenter(), fr = Input.FR, held = Input.fireHeld(), on = run.picked, p = GS.player, cd = on ? clamp(p.fireCd / p.interval, 0, 1) : 0, s = fireButton(fr, on ? (held ? 2 : 1) : 0); bl(s, F.x, F.y); if (on && cd > 0) { const n = 24, k = Math.round((1 - cd) * n); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 - 1.5708; c.fillStyle = i < k ? "#fff0a0" : "#4a1c14"; c.fillRect(Math.round(F.x + Math.cos(a) * (fr + 1.4) - 1), Math.round(F.y + 2 + sin(a) * (fr + 1.4) - 1), 2, 2); } } else if (on && !R.calm && !held) { const q = floor(R.now * 10) % 24, a = (q / 24) * 6.2832 - 1.5708; c.fillStyle = "#ffffff"; c.fillRect(Math.round(F.x + Math.cos(a) * (fr + 1.4) - 1), Math.round(F.y + 2 + sin(a) * (fr + 1.4) - 1), 3, 3); }
  T(txt("fireBtn"), F.x, F.y + fr * 0.62 + (held ? 3 : 0), 10, on ? "#ffffff" : "#c8d0e4", { out: on ? "#5a1c10" : "#28304a" }); if (!on && run.time < 1) T(txt("fireLocked"), F.x, F.y - fr - 14, 10, "#ffe9b0", { al: 0.9 }); c.globalAlpha = 1;
}
function skills(run) {
  const n = {}, L = []; for (const k of run.skills) { if (!n[k]) L.push(k); n[k] = (n[k] || 0) + 1; } for (const k of run.evos) L.push(k); if (!L.length) return; const per = 9, w = Math.min(L.length, per) * 20, x0 = R.w / 2 - w / 2, y0 = R.h - 32 - floor((L.length - 1) / per) * 20;
  L.forEach((k, i) => { const x = x0 + (i % per) * 20 + 10, y = y0 + floor(i / per) * 20 + 9, S = SKILLS[k], ev = run.evos.includes(k); bl(skillIcon(k, S ? S.cat : "evo", ev ? "V" : S ? S.rarity : "C", 18), x, y); if (n[k] > 1) T("x" + n[k], x + 6, y + 7, 10, "#fff0b0"); });
}
export function drawHud() {
  const run = GS.run, p = GS.player, ch = run.ch, c = R.c, t = R.now, B = run.boss, fight = B && (B.state === "intro" || B.state === "fight"); panel(4, 4, 306, 80, "dark", { r: 6, rivet: 1 });
  /* chapter */
  bl(medallion(14, "#e8a832", "#1f2f5c"), 23, 24); bl(emblem(ch.ep, 0.8), 23, 23); c.fillStyle = "#1a1430"; c.fillRect(15, 32, 17, 9); c.fillStyle = "#ffc52e"; c.fillRect(16, 33, 15, 7); T(String(ch.local), 23.5, 36.5, 10, "#3a1c0c", { out: null });
  T(fit(ch.name, 92), 42, 17, 10, "#fff0d0", { a: 0, out: null, b: 0 }); T(fit(txt("pkgShort_" + run.pkg.id) + (run.pkg.shownAs ? "→" + txt("pkgShort_" + run.pkg.ruleId) : ""), 92), 42, 30, 10, run.pkg.color, { a: 0, out: null });
  /* timer */
  const left = run.timer - run.time, r = left / run.timer, warn = run.picked && (fight ? B.time < 20 : r < 0.25), lx = 142, lw = 96; c.drawImage(lcd(lw, 27, warn && floor(t * 5) & 1).img, lx, 10); const val = run.picked ? (fight ? Math.ceil(B.time) : Math.ceil(left)) : run.timer, tc = !run.picked ? "#8aa0c8" : warn ? "#ff7a66" : fight ? "#ffb45a" : run.time <= ch.fast ? "#8affc8" : "#ffd84a"; bl(uiIcon(fight ? "skull" : "clock", 16), lx + 15, 21); T(mmss(val), lx + 58, 21, 20, tc, { out: null }); if (run.picked && !fight) { const w = lw - 12; c.fillStyle = "#28365c"; c.fillRect(lx + 6, 31, w, 2); c.fillStyle = run.time <= ch.fast ? "#ffc52e" : "#5f6a84"; c.fillRect(lx + 6, 31, Math.round(w * clamp(1 - run.time / ch.fast, 0, 1)), 2); }
  if (run.picked) { if (fight) T(txt("bossTimer"), 274, 17, 10, "#ffd23f", { out: null }); else for (let i = 0; i < 3; i++) bl(uiIcon(i < (run.time <= ch.fast ? 3 : 2) ? "star" : "star_off", 13), 261 + i * 13, 16); } else { const w = Math.round(textW(txt("timerWaits")) / 2) * 2 + 16; panel(190 - (w >> 1), 81, w, 18, "teal", { r: 4 }); T(txt("timerWaits"), 190, 90, 10, "#e8fff4", { b: 0 }); } const D = GS.world.drops.length; if (D > 1 && run.picked) { bl(uiIcon("box", 14), 258, 30); T(`${run.stats.drops}/${D}`, 268, 30, 10, "#8affd8", { a: 0, out: null }); } else { const W = GS.world, F = run.picked ? W.dropField : W.pickField, d = Math.max(0, Nav.fieldAt(F, p.x, p.y)); const py = run.picked ? 30 : 23; bl(uiIcon("pin", 14), 256, py - 1); T(Math.round(d * 2.4) + txt("m"), 265, py, 10, "#cfe0ff", { a: 0, out: null }); }
  /* health and parcel */
  const low = p.hp / p.maxHp < 0.3; bl(uiIcon("heart", low && floor(t * 6) & 1 ? 20 : 17), 16, 51); hpBar(26, 43, 120, 16, p.hp / p.maxHp, "hp", { id: "hp", ticks: Math.min(12, Math.round(p.maxHp / 25)), flash: p.flash > 0 }); T(`${Math.ceil(p.hp)}/${p.maxHp}`, 86, 50.5, 10, "#ffffff");
  bl(pkgIcon(run.pkg.id, Math.max(0, pkgStage(p, run)), 20), 160, 51); hpBar(172, 43, 128, 16, run.picked ? p.pkgHp / p.pkgMax : 0, "pkg", { id: "pkg", ticks: 8, flash: p.pkgFlash > 0 }); T(run.picked ? `${Math.ceil(p.pkgHp)}/${p.pkgMax}` : txt("waitOrder"), 236, 50.5, 10, run.picked ? "#ffffff" : "#a8b8dc");
  /* level */
  if (run.level !== st.lvl) { if (run.level > st.lvl && st.lvl) st.lvlT = t; st.lvl = run.level; } const lv = t - st.lvlT < 0.8 && floor(t * 10) & 1; bl(uiIcon("xp", 18), 16, 70); c.fillStyle = "#1a1430"; hpBar(26, 65, 274, 11, run.xp / Pi, "xp", { ticks: 10, flash: lv }); T(`${txt("runLv") === "runLv" ? "LV" : txt("runLv")} ${run.level}`, 30, 70, 10, "#ffffff", { a: 0 }); T(`${floor(run.xp)}/${Pi}${run.pendingPicks ? " ▲" : ""}`, 296, 70, 10, "#ffffff", { a: 1 });
  if (fight) bossBar(B); side(run, p, fight, r); skills(run);
}
function bossBar(B) {
  const E = B.e, y = 88, w = R.w - 12, v = Math.max(0, E.hp / E.maxHp), k = ["boss", "boss2", "boss3"][B.phase], enter = Math.min(1, B.t * 2.4), oy = Math.round((1 - enter) * -60); panel(6, y + oy, w, 40, B.phase === 2 ? "red" : "dark", { r: 6, rivet: 1 }); bl(medallion(18, B.phase === 2 ? "#ff8a5a" : "#e8a832", ["#23345f", "#5a2a2a", "#5a1430"][B.phase]), 28, y + 20 + oy); const h = headshot(E.sh, 30, B.phase); R.c.save(); R.c.beginPath(); R.c.arc(28, y + 20 + oy, 15, 0, 6.3); R.c.clip(); bl(h, 28, y + 35 + oy); R.c.restore();
  T(fit(E.d.name.toUpperCase(), 206), 52, y + 11 + oy, 10, "#ffe9a8", { a: 0, c2: "#ffc24a" }); for (let i = 0; i < 3; i++) bl(phaseGem(i <= B.phase, i), 314 + i * 13, y + 11 + oy); const bx = 50, bw = w - 54; hpBar(bx, y + 20 + oy, bw, 14, v, k, { id: "boss", flash: E.flash > 0 }); for (const q of B.def.phases.slice(1)) { const x = bx + 1 + Math.round((bw - 2) * q); R.c.fillStyle = "#1a1430"; R.c.fillRect(x - 1, y + 18 + oy, 4, 18); R.c.fillStyle = v <= q ? "#7f8ab0" : "#fff0c0"; R.c.fillRect(x, y + 19 + oy, 2, 16); } T(txt("bossPhase", B.phase + 1), bx + bw / 2, y + 26.5 + oy, 10, "#ffffff"); if (E.invuln > 0 && B.state === "fight") { bl(uiIcon("shield", 16), bx + bw - 10, y + 27 + oy); }
}
function side(run, p, fight, r) {
  let y = fight ? 134 : 90; const M = OrderMeter.meter(run), c = R.c; if (run.mods.shield) { const k = p.shield ? 1 : clamp(1 - p.shieldCd / run.mods.shieldCd, 0, 1); panel(6, y, 28, 28, p.shield ? "rare" : "glass", { r: 5 }); blA(uiIcon("shield", 20), 20, y + 14, p.shield ? 1 : 0.45); if (!p.shield) { c.fillStyle = "#7fd0ff"; c.fillRect(9, y + 23, Math.round(22 * k), 2); } }
  const x = run.mods.shield ? 38 : 6; if (M && run.picked) { if (M.v != null) { panel(x, y, 112, 28, "glass", { r: 5 }); const bad = M.rising ? M.v > 0.75 : M.v < M.fail + 0.1, ic = { meter_hot: "fire", meter_frozen: "snow", meter_fizzy: "toxic" }[M.key]; bl(uiIcon(ic, bad && floor(R.now * 6) & 1 ? 20 : 17), x + 14, y + 14); T(fit(txt(M.key), 82), x + 26, y + 9, 10, bad ? "#ff8a78" : "#fff0d0", { a: 0, out: null, b: 0 }); hpBar(x + 25, y + 15, 80, 9, M.v, [M.c1, M.c2, "#1a2a50"], { flash: bad && floor(R.now * 5) & 1 }); c.fillStyle = "#ff4a3a"; c.fillRect(x + 26 + Math.round(78 * M.fail) - 1, y + 13, 2, 13); } else { const v = p.pkgHp / p.pkgMax; panel(x, y, 96, 28, v >= 0.8 ? "epic" : "red", { r: 5 }); bl(uiIcon("crown", 18), x + 14, y + 14); T(fit(txt("meter_vip"), 66), x + 26, y + 9, 10, "#fff0d0", { a: 0, out: null, b: 0 }); T(Math.round(v * 100) + "%", x + 26, y + 20, 10, v >= 0.8 ? "#e8d0ff" : "#ffd0c0", { a: 0, out: null }); } }
  if (run.mods.lastMinute && run.picked && r < 0.3) { panel(R.w - 104, y, 98, 22, "teal", { r: 5 }); bl(uiIcon("bolt", 16), R.w - 92, y + 11); T("LAST MINUTE!", R.w - 82, y + 11, 10, "#ffffff", { a: 0, out: "#0f5a56" }); }
}
export function drawEdges() { const run = GS.run, p = GS.player; if (!R.low) bl(edgeFrame(R.w, R.h, "#0c0a20", 0.55), 0, 0); if (run.state === "play" && p.hp / p.maxHp < 0.3) blA(edgeFrame(R.w, R.h, "#ff2c3a", 1), 0, 0, R.calm ? 0.55 : 0.5 + 0.3 * sin(R.now * 6)); if (run.turboT > 0 && !R.low) blA(edgeFrame(R.w, R.h, "#5fd8ff", 0.7), 0, 0, 0.5); }
/** Delivered / failed banner while the run is ending. */
export function drawEnding() {
  const run = GS.run, c = R.c, ok = run.success, u = clamp((ok ? 1.7 : 1.5) - run.endT, 0, 2), k = Math.min(1, u * 3.4), y = Math.round(R.h * 0.36), final = ok && run.boss; c.fillStyle = `rgba(10,8,26,${Math.min(0.5, u * 0.6)})`; c.fillRect(0, 0, R.w, R.h);
  if (ok && !R.low) { const cx = R.w / 2; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832 + R.now * 0.5; c.fillStyle = i & 1 ? "rgba(255,210,90,.16)" : "rgba(255,240,180,.1)"; c.beginPath(); c.moveTo(cx, y); c.lineTo(cx + Math.cos(a) * 340 * k, y + sin(a) * 340 * k); c.lineTo(cx + Math.cos(a + 0.22) * 340 * k, y + sin(a + 0.22) * 340 * k); c.fill(); } }
  const h = ok ? 58 : 74, bw = Math.round(R.w * k), bx = Math.round((R.w - bw) / 2); if (bw > 20) panel(bx - 6, y - h / 2, bw + 12, h, ok ? "gold" : "red", { r: 2, th: 3 }); if (k >= 1) { const pop = u < 0.42 ? 1 : 0, lab = ok ? txt("delivered") : txt("failed"), sz = textW(lab) * 3 < 330 ? 30 : textW(lab) * 2.5 < 330 ? 25 : 20; T(lab, R.w / 2, y - (ok ? 1 : 11), sz + pop * 5, "#ffffff", { c2: ok ? "#fff0b0" : "#ffd8c8", out: ok ? "#8a3a10" : "#5a0f1c", sh: 1 }); if (!ok) T(txt("fail_" + run.reason), R.w / 2, y + 17, 10, "#fff0e0", { out: "#5a0f1c" }); if (ok) { const n = final ? 7 : 5; for (let i = 0; i < n; i++) { const q = clamp((u - 0.35 - i * 0.07) * 6, 0, 1); if (q > 0) bl(uiIcon(i === (n >> 1) ? (final ? "crown" : "box") : "star", 24), R.w / 2 + (i - (n >> 1)) * 30, y - h / 2 - 16 - Math.abs(sin(R.now * 4 + i)) * 3 * q); } } }
}
export { View, Save, screenSpace, light, uiIcon };
