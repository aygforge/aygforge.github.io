/* Opens a build under a virtual clock with seeded Math.random, so runs are deterministic and independent of rendering. */
import { createRequire } from "node:module";
import { resolve } from "node:path";
const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch { pw = require("/opt/node22/lib/node_modules/playwright"); }
export const NEW = resolve(new URL("../dist/DeliveRogue_PremiumVisualOverhaul_Standalone.html", import.meta.url).pathname);
export const launch = () => pw.chromium.launch({ args: ["--no-sandbox"] });
export function virtualClock() {
  let now = 1000, id = 1, raf = [], tm = []; const D = Date, base = D.UTC(2026, 0, 15, 9, 0, 0); let s = 12345;
  window.__seed = (v) => { s = v | 0; }; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  performance.now = () => now; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(base + now); } static now() { return base + now; } };
  window.requestAnimationFrame = (f) => { raf.push([++id, f]); return id; }; window.cancelAnimationFrame = (i) => { raf = raf.filter((r) => r[0] !== i); };
  window.setTimeout = (f, d = 0, ...a) => { tm.push({ i: ++id, t: now + d, f: () => f(...a) }); return id; }; window.clearTimeout = (i) => { tm = tm.filter((t) => t.i !== i); }; window.setInterval = (f, d) => { const i = ++id, r = () => { f(); tm.push({ i, t: now + d, f: r }); }; tm.push({ i, t: now + d, f: r }); return i; }; window.clearInterval = window.clearTimeout;
  window.__tick = (n = 1, dt = 1000 / 60) => { for (let k = 0; k < n; k++) { now += dt; for (const t of tm.filter((q) => q.t <= now).sort((a, b) => a.t - b.t)) { tm = tm.filter((q) => q !== t); try { t.f(); } catch (e) { console.error("timer", e.stack || e); } } const q = raf; raf = []; for (const [, f] of q) f(now); } };
}
/** Opens the game and advances to the main menu. */
export async function open(browser, html, { view = { width: 390, height: 844 }, dpr = 1, save = null, script = null } = {}) {
  const ctx = await browser.newContext({ viewport: view, deviceScaleFactor: dpr, hasTouch: true }), p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text())); await p.addInitScript(virtualClock); if (save) await p.addInitScript((s) => { for (const k in s) if (localStorage.getItem(k) === null) localStorage.setItem(k, s[k]); }, save); if (script) await p.addInitScript(script);
  await p.goto("file://" + resolve(html) + "?debug=1"); let ok = false; for (let i = 0; i < 900 && !ok; i++) ok = await p.evaluate(() => { window.__tick(12); return !!(window.__DR && window.__DR.Scenes.current === "MainMenu"); }); if (!ok) throw new Error("menu not reached: " + errs.slice(0, 4).join(" | ")); return { p, ctx, errs };
}
/** Bot used by the parity and coverage tests. Installed as window.__bot. */
export function installBot() {
  const D = window.__DR, G = D.G; const h32 = (h, v) => Math.imul(h ^ (Math.round(v * 1000) | 0), 16777619) >>> 0;
  const hash = () => { let h = 2166136261; const p = G.player, r = G.run; for (const v of [p.x, p.y, p.hp, p.pkgHp, r.time, r.xp, r.level, r.stats.kills || 0, G.enemies.length, G.proj.length, G.eproj.length, G.lobs.length, G.zones.length, G.puddles.length, r.boss ? r.boss.phase * 10 + r.boss.e.hp : 0]) h = h32(h, v); for (const e of G.enemies) { h = h32(h, e.x); h = h32(h, e.y); h = h32(h, e.hp); for (let i = 0; i < e.state.length; i++) h = h32(h, e.state.charCodeAt(i)); } for (const q of G.eproj) h = h32(h, q.x + q.y * 7); return h; };
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  window.__bot = {
    hash, steer() { const p = G.player, W = G.world, F = G.run.picked ? W.dropField : W.pickField, c = Math.floor(p.x / 24), r = Math.floor(p.y / 24); let b = null, v = 1e9; for (const [dx, dy] of DIRS) { const X = (c + dx) * 24 + 12, Y = (r + dy) * 24 + 12, d = D.Nav.fieldAt(F, X, Y); if (d < 0 || (dx && dy && (D.Nav.fieldAt(F, X, r * 24 + 12) < 0 || D.Nav.fieldAt(F, c * 24 + 12, Y) < 0))) continue; if (d < v) { v = d; b = [X - p.x, Y - p.y]; } } const J = D.Input.joy; if (!b) { J.dx = J.dy = 0; return; } const L = Math.hypot(...b) || 1; J.dx = b[0] / L; J.dy = b[1] / L; const B = G.run.boss; if (B && B.state === "fight") { const a = G.t * 0.9; J.dx = Math.cos(a); J.dy = Math.sin(a) * 0.8; } },
    begin(n, seed, god) { window.__seed(seed); D.Game.start ? D.Game.start(n) : D.UI.go("FightScene", { chapter: n }); this.god = god; },
    step(n) { const J = D.Input; for (let i = 0; i < n && G.run; i++) { const r = G.run; if (r.state === "pick") { D.Game.choose(r.offer[0]); continue; } if (r.state === "revive") { r.revived = true; D.Game.declineRevive ? D.Game.declineRevive() : D.Game.giveUp ? D.Game.giveUp() : 0; } if (r.state === "done" || r.state === "ending") return false; J.enabled = true; this.steer(); J.joy.active = true; J.fire.active = true; if (this.god) { if (r.boss && r.boss.state === "fight") { const e = r.boss.e; r.boss.time = Math.max(r.boss.time, 30); if (!(e.invuln > 0)) e.hp = Math.max(1, e.hp - e.maxHp * 0.0004); }  G.player.hp = Math.max(G.player.hp, G.player.maxHp * 0.7); G.player.pkgHp = Math.max(G.player.pkgHp, G.player.pkgMax * 0.6); } D.Game.update(D.STEP); } return true; },
  };
}
