/*
 * LiveStage: runs the real game loop (Game.update + Renderer.frame) inside the viewer. Boss attacks, telegraphs, summons,
 * phase changes, hazards and creature AI shown here are the shipped code paths, not re-enactments.
 */
import { Game } from "../core/game.js";
import { GS, View } from "../core/state.js";
import { Save } from "../core/save.js";
import { Input } from "../core/input.js";
import { Renderer } from "../render/renderer.js";
import { R } from "../render/core.js";
import { Nav } from "../core/nav.js";
import { CHAPTERS } from "../data/chapters.js";
import { ENEMIES } from "../data/enemies.js";
const FOE = { idle: "bekliyor", alert: "fark etti", chase: "takip", windup: "saldırı hazırlığı", strike: "vuruş", recover: "toparlanma", stunned: "sersem", slam: "yere vuruş", roll: "yuvarlanma", leap: "sıçrama", charge: "hücum", aim: "nişan", mark: "işaretleme", return: "geri dönüş", dead: "yenildi" };
const STEP = 1 / 60, HP = [0.96, 0.62, 0.22];
export const Live = {
  on: false, mode: "", speed: 1, paused: false, hud: false, fire: false, auto: true, phase: 0, atk: "", scroll: 0, acc: 0, drag: null, enemies: true, status: "", err: "",
  init(cv) { this.cv = cv; Renderer.init(cv); const at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * View.w, ((e.clientY - r.top) / r.height) * View.h]; };
    cv.addEventListener("pointerdown", (e) => { this.drag = at(e); try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } this.auto = false; }); cv.addEventListener("pointermove", (e) => { if (!this.drag) return; const q = at(e); if (this.mode === "tour") this.scroll += this.drag[1] - q[1]; else if (GS.player) { const a = GS.world.arena, P = GS.player; P.x = Math.max(60, Math.min(300, q[0])); P.y = q[1] + R.camY; if (this.mode === "boss" && a) P.y = Math.max(a.top + 130, Math.min(a.bottom - 20, P.y)); P.dir = Math.abs(q[0] - this.drag[0]) > Math.abs(q[1] - this.drag[1]) ? (q[0] < this.drag[0] ? 2 : 3) : q[1] < this.drag[1] ? 1 : 0; } this.drag = q; }); for (const t of ["pointerup", "pointercancel"]) cv.addEventListener(t, () => (this.drag = null)); cv.addEventListener("wheel", (e) => { if (this.mode === "tour") { this.scroll += e.deltaY * 0.6; e.preventDefault(); } }, { passive: false }); },
  size(w, h) { const V = Math.max(this.mode === "boss" ? 520 : 420, Math.min(800, Math.round((360 * h) / Math.max(1, w)))), z = Math.min(w / 360, h / V); View.h = V; View.scale = z; View.w = 360; this.cv.style.width = 360 * z + "px"; this.cv.style.height = V * z + "px"; Renderer.resize(); View.dpr = this.cv.width / (360 * z); },
  low(v) { View.low = v; Save.data.settings.lowGfx = v; if (this.cv) Renderer.resize(); },
  begin(ch, o) { Game.start(ch, o); const r = GS.run; Game.beginPicks(); let k = 0; while (r.state === "pick" && k++ < 9) Game.choose(r.offer[0]); r.state = "play"; r.picked = true; this.on = true; this.err = ""; this.acc = 0; return r; },
  boss(ep, phase = 0, atk = "", intro = false) { const c = CHAPTERS.find((x) => x.ep === ep && x.boss); this.mode = "boss"; this.ep = ep; this.phase = phase; this.atk = atk; this.auto = true; const r = this.begin(c.n, { startAt: "arena" }), a = GS.world.arena, P = GS.player; P.x = a.cx; P.y = a.bottom - 70; GS.enemies = GS.enemies.filter((e) => e.boss); this.base = r.boss.def; this.clock = 0; this.kill = false; this.want = 0; if (!intro) { this.burn(2.2); const B = r.boss; for (let p = 1; p <= phase; p++) { this.want = p; B.e.invuln = 0; B.e.hp = B.e.maxHp * HP[p]; this.burn(1.4); } } this.force(atk); },
  /** advance the simulation without drawing */
  burn(s) { for (let i = 0; i < s / STEP; i++) this.step(); },
  force(id) { const B = GS.run && GS.run.boss; if (!B) return; this.atk = id; B.def = id ? Object.assign({}, this.base, { pools: [[id], [id], [id]] }) : this.base; B.queue = []; B.atk = null; B.cd = 0.35; },
  toPhase(p) { const B = GS.run && GS.run.boss; if (!B || B.state !== "fight" || p <= B.phase) return this.boss(this.ep, p, this.atk); this.phase = this.want = p; B.e.invuln = 0; B.e.hp = B.e.maxHp * HP[p]; },
  defeat() { const B = GS.run && GS.run.boss; if (!B || B.state === "dead") return this.boss(this.ep, 2, this.atk); this.kill = true; },
  enemy(id) { const d = ENEMIES[id]; this.mode = "enemy"; this.ep = d.ep; this.id = id; this.auto = true; this.kill = false; this.clock = 0; const pool = CHAPTERS.filter((c) => c.ep === d.ep && !c.boss); let best = null; for (const c of pool) { this.begin(c.n); for (const E of GS.enemies) if (E.id === id || (E.d && E.d.id === id)) { let q = 0; for (const [x, y] of [[0, 40], [0, 84], [-40, 70], [40, 70], [-36, 96], [36, 96]]) if (!Nav.isSolidT(Nav.tileAt(Math.floor((E.x + x) / 24), Math.floor((E.y + y) / 24))) && Nav.los(E.x, E.y - 8, E.x + x, E.y + y - 8)) q++; if (!best || q > best.q) best = { q, n: c.n, idx: E.idx }; } if (best && best.q === 6) break; } if (best) { this.begin(best.n); const E = GS.enemies.find((e) => e.idx === best.idx); GS.enemies = [E]; const P = GS.player; P.x = E.x; P.y = E.y + 90; this.home = { x: E.x, y: E.y }; this.slow = d.speed < 40 ? 0.6 : 1; return true; } this.on = false; return false; },
  tour(ch, y) { this.mode = "tour"; this.ch = ch; const r = this.begin(ch); this.scroll = y ?? GS.world.h; this.auto = false; void r; },
  /** camera stops for the environment tab */
  stops() { const W = GS.world, o = {}, add = (k, l) => l && l.length && (o[k] = l.map((q) => (typeof q === "number" ? q : q.y)).sort((a, b) => b - a)); add("Buhar jeti", GS.jets); add("Izgara / alev", GS.grates); add("Servis arabası", GS.carts); add("Teslim alma", [W.pickup || W.start].filter(Boolean)); add("İyileşme", [].concat(W.heals || []).filter((q) => q && q.y != null)); add("Kontrol noktası", [].concat(W.checkpoint || W.cp || []).filter((q) => q && q.y != null)); add("Teslimat noktası", (W.drops || []).filter((q) => q.y != null)); if (W.arena) o["Boss arenası"] = [(W.arena.top + W.arena.bottom) / 2]; return o; },
  step() {
    const r = GS.run, P = GS.player, B = r.boss; if (r.ended) return; r.time = Math.min(r.time, 5); P.hp = P.maxHp; P.pkgHp = P.pkgMax; r.xp = 0; if (r.state === "pick") { let k = 0; while (r.state === "pick" && k++ < 9) Game.choose(r.offer[0]); } if (r.state !== "play") r.state = "play"; this.clock += STEP; const t = this.clock; Input.fire.active = !!(this.fire || this.kill); Input.enabled = true;
    if (this.mode === "boss" && B) { const a = GS.world.arena; B.time = 60; if (this.auto && B.state !== "dead") { P.x = a.cx + Math.sin(t * 0.7) * 84; P.y = (a.top + a.bottom) / 2 + 44 + Math.sin(t * 1.1) * 44; P.dir = 1; } if (this.kill && B.state === "fight") { B.e.invuln = 0; B.e.hp = 1; P.x = B.e.x; P.y = B.e.y + 80; } else if (B.state === "fight" && B.phase >= this.want && B.e.hp < B.e.maxHp * HP[B.phase] * 0.9) B.e.hp = B.e.maxHp * HP[B.phase]; if (B.state === "fight") this.phase = B.phase; }
    if (this.mode === "enemy") { const E = GS.enemies[0]; if (E && !this.kill && !E.dead) E.hp = Math.max(E.hp, E.maxHp * 0.7); if (this.kill && E) E.hp = Math.min(E.hp, 1); if (this.auto && E) { const near = E.state === "dormant" ? Math.max(0, 1 - t / 1.6) : 1; P.x = this.home.x + Math.sin(t * 0.8) * 40 * near; P.y = this.home.y + 26 + (58 * (this.slow || 1) + Math.sin(t * 1.3) * 18) * near; P.dir = 1; } if (E && E.dead) { this.dead = (this.dead || 0) + STEP; if (this.dead > 1.6) { this.dead = 0; this.enemy(this.id); return; } } else this.dead = 0; }
    if (this.mode === "tour" && !this.enemies) GS.enemies.length = 0; if (this.mode === "tour") { for (const E of GS.enemies) E.active = false; }
    Game.update(STEP); if (this.mode === "tour") { const m = Math.max(0, GS.world.h - View.h); this.scroll = Math.max(0, Math.min(m, this.scroll)); GS.cam.y = this.scroll; }
  },
  frame(dt) {
    if (!this.on || !GS.run) return; R.bare = !this.hud; if (!this.paused) { this.acc = Math.min(0.2, this.acc + dt * this.speed); while (this.acc >= STEP) { this.acc -= STEP; this.step(); if (!this.on) return; } } else if (this.mode === "tour") GS.cam.y = this.scroll = Math.max(0, Math.min(Math.max(0, GS.world.h - View.h), this.scroll)); Renderer.frame(true);
    const B = GS.run.boss; this.status = this.mode === "boss" && B ? `${{ intro: "Giriş", fight: "Dövüş", dead: "Yenildi", idle: "Bekliyor" }[B.state] || B.state} · Evre ${B.phase + 1}` + (B.atk ? ` · ${B.atk.base} · ${{ warn: "UYARI", active: "AKTİF", recover: "TOPARLANMA" }[B.atk.stage]} ${B.atk.t.toFixed(2)} sn` : "") : this.mode === "enemy" ? `Durum: ${FOE[(GS.enemies[0] || {}).state] || (GS.enemies[0] || {}).state || "-"}` : this.mode === "tour" ? `Bölüm ${this.ch} · ${Math.round((1 - GS.cam.y / Math.max(1, GS.world.h - View.h)) * 100)}%` : "";
  },
};
