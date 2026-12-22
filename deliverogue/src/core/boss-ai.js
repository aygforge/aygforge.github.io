import { BOSSES, CONFIG } from "../data/world.js";
import { TAU, clamp, dist } from "./util.js";
import { ENEMIES } from "../data/enemies.js";
import { Nav } from "./nav.js";

let ve = null;
function hl(e, a) {
  let s = e - a;
  for (; s > Math.PI; ) s -= TAU;
  for (; s < -Math.PI; ) s += TAU;
  return s;
}
const Hi = {};
function kl(e) {
  if (Hi[e.id]) return Hi[e.id];
  const a = e.pools,
    s = a[2].filter((o) => !o.includes("+")),
    i = s.map((o, d) => o.replace(/\d+$/, "") + "+" + s[(d + 1) % s.length].replace(/\d+$/, "")).filter((o) => o.split("+")[0] !== o.split("+")[1]);
  return (Hi[e.id] = Object.assign({}, e, { pools: [a[1].slice(), a[2].slice(), a[2].concat(i)], nmCombo: !0 }));
}
export const BossMgr = {
    bind(e) {
      ve = e;
    },
    setup(e, a) {
      if (!e.ch.boss || !a.arena) {
        e.boss = null;
        return;
      }
      const s = e.nm ? kl(BOSSES[e.ch.boss]) : BOSSES[e.ch.boss],
        i = a.arena,
        o = e.mm || {};
      let d = ENEMIES[e.ch.boss];
      o.espd && o.espd !== 1 && ((d = Object.create(d)), (d.speed *= o.espd));
      const m = Math.round(s.hp * (o.ehp || 1) * (o.bossHp || 1)),
        R = {
          idx: ve.G.enemies.length,
          id: d.id,
          d,
          sh: d.short,
          ai: "boss",
          x: i.cx,
          y: i.top + 80,
          half: s.half,
          hp: m,
          maxHp: m,
          home: { x: i.cx, y: i.top + 80 },
          active: !1,
          state: "dormant",
          t: 0,
          cd: 0,
          ccd: 0,
          mcd: 0,
          dirx: 0,
          diry: 1,
          face: 1,
          flash: 0,
          slowT: 0,
          burn: null,
          poison: null,
          dotT: 0,
          vuln: 0,
          invuln: 0,
          dead: !1,
          deadT: 0,
          anim: 0,
          shots: 0,
          stuck: 0,
          wob: 0,
          lx: 0,
          ly: 0,
          jz: 0,
          steamCyc: -1,
          seen: !1,
          boss: !0,
        };
      (ve.G.enemies.push(R),
        (e.boss = {
          def: s,
          e: R,
          state: "idle",
          phase: 0,
          time: s.time || CONFIG.bossArenaTime,
          atk: null,
          queue: [],
          cd: 1.4,
          t: 0,
          helperSeq: 0,
          attacks: 0,
          hitsTaken: 0,
          phaseLog: [],
        }));
    },
    inArena(e) {
      return !!e.boss && (e.boss.state === "intro" || e.boss.state === "fight");
    },
    update(e, a) {
      const s = e.boss;
      if (!s) return null;
      const i = ve.G,
        o = i.player,
        d = i.world.arena;
      return s.state === "idle"
        ? (o.y < d.bottom - o.half - 4 && o.y > d.top && this.start(e), null)
        : (s.state === "intro" || s.state === "fight") &&
            ((s.time -= a),
            (s.t += a),
            s.state === "intro" && s.t >= 1.6 && ((s.state = "fight"), (s.e.state = "fight"), (s.e.active = !0), (s.dmg0 = e.stats.playerDmg)),
            s.time <= 0)
          ? ((s.time = 0), "bossTime")
          : null;
    },
    start(e) {
      const a = e.boss,
        s = ve.G,
        i = s.world;
      (i.gates.entry.forEach((o) => {
        i.block[o] = 1;
      }),
        (a.state = "intro"),
        (a.t = 0),
        (a.e.state = "intro"),
        (a.e.invuln = 1.6),
        (a.e.seen = !1),
        ve.activate(a.e),
        ve.Fx.shake(6),
        ve.Audio.play("slam"),
        ve.Fx.text(s.player.x, s.player.y - 40, ve.T("bossGateClosed"), "#ff9a3c", 12, 1.6),
        ve.showHint("tut_boss"));
    },
    tickBoss(e, a) {
      const s = ve.G.run,
        i = s.boss;
      if (!i || i.state === "idle" || i.state === "dead") return;
      const o = ve.G,
        d = o.player,
        m = o.world.arena,
        R = i.def;
      e.invuln -= a;
      const v = i.atk;
      if (!(v && i.def.attacks[v.base].type === "dash" && v.stage !== "warn")) {
        const h = e.d.speed * (e.slowT > 0 ? 0.7 : 1),
          b = clamp(d.x, m.left + 46, m.right - 46),
          T = m.top + 78 + Math.sin(e.anim * 0.8) * 5;
        ((e.x += clamp(b - e.x, -h * a, h * a)), (e.y = Math.abs(e.y - T) > 8 ? e.y + (T - e.y) * Math.min(1, a * 4) : T));
      }
      if (((e.face = d.x < e.x ? -1 : 1), i.state !== "fight")) return;
      const S = e.hp / e.maxHp,
        y = S <= R.phases[2] ? 2 : S <= R.phases[1] ? 1 : 0;
      if (y > i.phase) {
        ((i.phase = y),
          i.phaseLog.push(y),
          (i.atk = null),
          (i.queue = []),
          (i.cd = 1.2),
          (e.invuln = 1.2),
          ve.Fx.ring(e.x, e.y - 30, "#ff6b3a", 80, 0.8),
          ve.Fx.shake(7),
          ve.Audio.play("slam"),
          ve.Fx.text(e.x, e.y - 70, ve.T("bossPhase", y + 1), "#ff9a3c", 13, 1.4),
          ve.Bus.emit("BOSS_PHASE", { phase: y }));
        return;
      }
      const M = R.cadence[i.phase];
      if (!i.atk) {
        if (((i.cd -= a), i.cd > 0)) return;
        if (!i.queue.length) {
          const h = R.pools[i.phase];
          i.queue = h[Math.floor(s.crng.next() * h.length)].split("+");
        }
        this.begin(s, i.queue.shift(), M);
        return;
      }
      const t = i.atk,
        l = R.attacks[t.base];
      if (((t.t += a), t.stage === "warn" && t.t >= t.warn)) ((t.stage = "active"), (t.t = 0), this.activeStart(s, t, l));
      else if (t.stage === "active") {
        if (l.type === "sweep") ((t.a = t.a0 + (t.t / l.active - 0.5) * 2 * l.arc), (t.tick -= a), t.tick <= 0 && ((t.tick = l.tick), this.coneHit(s, t, l)));
        else if (l.type === "ring") ((t.tick -= a), t.tick <= 0 && ((t.tick = l.tick), this.ringHit(s, t, l)));
        else if (l.type === "dash") {
          const h = Math.min(1, t.t / l.active);
          ((e.x = t.sx + (t.tx - t.sx) * h),
            (e.y = t.sy + (t.ty - t.sy) * h),
            !t.hit &&
              dist(e.x, e.y, d.x, d.y) < l.r + d.half &&
              ((t.hit = !0), ve.hurtPlayer(l.dmg, { pkg: l.pkg, kx: Math.sign(d.x - e.x) || 1, ky: 0.4, kf: 120, boss: !0 })));
        } else if (l.type === "chase") {
          const h = t.marks[0],
            b = dist(h.x, h.y, d.x, d.y) || 1,
            T = l.speed * a;
          ((h.x = clamp(h.x + ((d.x - h.x) / b) * T, m.left + 16, m.right - 16)),
            (h.y = clamp(h.y + ((d.y - h.y) / b) * T, m.top + 20, m.bottom - 16)),
            (t.tick -= a),
            t.tick <= 0 &&
              ((t.tick = l.tick),
              ve.Fx.steam(h.x, h.y, 2, h.r),
              dist(h.x, h.y, d.x, d.y) < h.r + d.half && ve.hurtPlayer(l.dmg, { pkg: l.pkg, kx: Math.sign(d.x - h.x) || 1, ky: 0.3, kf: 50, boss: !0 })));
        } else if (l.type === "disc") {
          for (const h of t.discs)
            ((h.x += h.vx * a),
              (h.y += h.vy * a),
              (h.x < m.left + 10 || h.x > m.right - 10) && ((h.vx = -h.vx), (h.x = clamp(h.x, m.left + 10, m.right - 10)), h.b--),
              (h.y < m.top + 14 || h.y > m.bottom - 10) && ((h.vy = -h.vy), (h.y = clamp(h.y, m.top + 14, m.bottom - 10)), h.b--),
              !h.hit &&
                h.b >= 0 &&
                dist(h.x, h.y, d.x, d.y - 4) < l.r + d.half &&
                ((h.hit = !0), ve.hurtPlayer(l.dmg, { pkg: l.pkg, kx: Math.sign(h.vx) || 1, ky: Math.sign(h.vy) || 1, kf: 90, boss: !0 })));
          t.discs = t.discs.filter((h) => h.b >= 0 && !h.hit);
        }
        t.t >= l.active && ((t.stage = "recover"), (t.t = 0), t.waves > 1 && (t.waves--, (t.stage = "warn"), (t.t = 0), (t.warn = 0.45), this.aim(s, t, l)));
      } else t.stage === "recover" && t.t >= t.recover && ((i.atk = null), (i.cd = i.queue.length ? 0.15 : 0.55 * M), i.attacks++);
    },
    begin(e, a, s) {
      const i = e.boss,
        o = i.def,
        d = /^([a-z]+?)(\d)$/.exec(a),
        m = d ? d[1] : a,
        R = o.attacks[m],
        v = {
          kind: a,
          base: m,
          type: R.type,
          stage: "warn",
          t: 0,
          warn: R.warn * s,
          recover: R.recover * s,
          hit: !1,
          marks: [],
          waves: d ? +d[2] : 1,
          tick: 0,
        };
      (this.aim(e, v, R), (i.atk = v), ve.Audio.play("warn", 0.2));
    },
    aim(e, a, s) {
      const i = e.boss,
        o = i.def,
        d = ve.G.player,
        m = i.e,
        R = ve.G.world.arena,
        v = o.counts[a.base];
      if (((a.hit = !1), s.type === "cone" || s.type === "sweep"))
        ((a.a = Math.atan2(d.y - (m.y - 20), d.x - m.x)), (a.a0 = a.a), (a.half = s.half), (a.range = s.range));
      else if (s.type === "circles") ((a.n = v[i.phase]), (a.marks = this.marks(e, "circles", a.n, s.r)));
      else if (s.type === "rain") a.marks = this.marks(e, "rain", v[i.phase], s.r);
      else if (s.type === "slam") a.marks = [{ x: m.x, y: m.y - 10, r: s.r }];
      else if (s.type === "chase") a.marks = [{ x: m.x, y: m.y + 20, r: s.r }];
      else if (s.type === "dash") ((a.sx = m.x), (a.sy = m.y), (a.tx = clamp(d.x, R.left + 30, R.right - 30)), (a.ty = clamp(d.y, R.top + 40, R.bottom - 30)));
      else if (s.type === "disc") {
        const f = v[i.phase],
          S = Math.atan2(d.y - m.y, d.x - m.x);
        a.dirs = [];
        for (let y = 0; y < f; y++) a.dirs.push(S + (y - (f - 1) / 2) * (s.spread || 0.5));
      } else if (s.type === "lines") {
        const f = v[i.phase];
        a.marks = [{ x: clamp(d.x, R.left + s.w / 2, R.right - s.w / 2), w: s.w }];
        for (let S = 1; S < f; S++) a.marks.push({ x: R.left + s.w / 2 + e.crng.next() * (R.right - R.left - s.w), w: s.w });
      } else if (s.type === "wave") {
        const f = v[i.phase];
        a.marks = [];
        for (let S = 0; S < f; S++) {
          const y = clamp(d.y + (S - (f - 1) / 2) * (s.h * 2.4), R.top + 30, R.bottom - 20),
            M = R.left + 20 + e.crng.next() * (R.right - R.left - 40 - s.gap);
          a.marks.push({ y, h: s.h, gx: M, gw: s.gap });
        }
      }
    },
    marks(e, a, s, i) {
      const o = ve.G.world.arena,
        d = ve.G.player,
        m = [{ x: d.x, y: d.y, r: i }];
      for (let R = 1; R < s; R++) {
        const v = o.left + 20 + e.crng.next() * (o.right - o.left - 40),
          f = a === "rain" ? o.top + 30 + e.crng.next() * (o.bottom - o.top - 50) : clamp(d.y + (e.crng.next() - 0.5) * 160, o.top + 30, o.bottom - 20);
        m.push({ x: a !== "rain" ? clamp(d.x + (e.crng.next() - 0.5) * 170, o.left + 16, o.right - 16) : v, y: f, r: i });
      }
      return m;
    },
    activeStart(e, a, s) {
      const i = ve.G.player;
      if (s.type === "cone") this.coneHit(e, a, s);
      else if (s.type === "sweep" || s.type === "ring" || s.type === "chase") a.tick = 0;
      else if (s.type === "circles" || s.type === "rain" || s.type === "slam") {
        let o = !1;
        for (const d of a.marks)
          if (
            (ve.Fx.ring(d.x, d.y, s.steam ? "#ffffff" : s.col || "#ffb070", d.r + 4, 0.35),
            s.steam && ve.Fx.steam(d.x, d.y, 4, d.r),
            s.pud &&
              !Nav.blocked(d.x, d.y, 2, !1) &&
              ve.G.puddles.push({ x: d.x, y: d.y, r: s.pud.r, t: s.pud.dur, max: s.pud.dur, kind: "boss", col: s.pud.col, dot: s.pud.dot || 0, tick: 0 }),
            !o &&
              dist(d.x, d.y, i.x, i.y) < d.r + i.half &&
              ((o = !0),
              ve.hurtPlayer(s.dmg, { pkg: s.pkg, steam: !!s.steam, kx: Math.sign(i.x - d.x) || 1, ky: 0.3, kf: s.type === "slam" ? 140 : 60, boss: !0 }),
              !s.pud))
          )
            break;
        (s.type === "slam" && ve.Fx.shake(6), ve.Audio.play(s.steam ? "steam" : s.type === "slam" ? "slam" : "hit", 0.2));
      } else if (s.type === "wave") {
        for (const o of a.marks)
          if (
            (ve.Fx.ring(o.gx + o.gw / 2, o.y, "#bfe9ff", 20, 0.3),
            Math.abs(i.y - o.y) < o.h / 2 + i.half && !(i.x > o.gx + i.half * 0.5 && i.x < o.gx + o.gw - i.half * 0.5))
          ) {
            ve.hurtPlayer(s.dmg, { pkg: s.pkg, kx: 0, ky: Math.sign(i.y - o.y) || 1, kf: 70, boss: !0 });
            break;
          }
        ve.Audio.play("hit", 0.2);
      } else if (s.type === "disc") {
        const o = e.boss.e;
        ((a.discs = a.dirs.map((d) => ({ x: o.x, y: o.y - 10, vx: Math.cos(d) * s.speed, vy: Math.sin(d) * s.speed, b: s.bounces, hit: !1 }))),
          ve.Audio.play("leap", 0.2));
      } else if (s.type === "lines") {
        const o = ve.G.world.arena;
        let d = !1;
        for (const m of a.marks) {
          for (let R = o.top + 30; R < o.bottom; R += 40) ve.Fx.burst(m.x, R, s.col || "#5fbf4a", 2, 50, 1.6);
          (s.pud &&
            !Nav.blocked(m.x, i.y, 2, !1) &&
            m === a.marks[0] &&
            ve.G.puddles.push({ x: m.x, y: i.y, r: s.pud.r, t: s.pud.dur, max: s.pud.dur, kind: "boss", col: s.pud.col, dot: s.pud.dot || 0, tick: 0 }),
            !d &&
              Math.abs(i.x - m.x) < m.w / 2 + i.half * 0.6 &&
              ((d = !0), ve.hurtPlayer(s.dmg, { pkg: s.pkg, kx: Math.sign(i.x - m.x) || 1, ky: 0, kf: 90, boss: !0 })));
        }
        (ve.Fx.shake(3), ve.Audio.play("slam", 0.2));
      } else s.type === "dash" ? ve.Audio.play("slam", 0.2) : s.type === "summon" && this.summon(e);
    },
    ringHit(e, a, s) {
      const i = e.boss.e,
        o = ve.G.player,
        d = dist(i.x, i.y - 10, o.x, o.y);
      (ve.Fx.ring(i.x, i.y - 10, "#ffffff", s.r1, 0.25),
        d > s.r0 - o.half &&
          d < s.r1 + o.half &&
          ve.hurtPlayer(s.dmg, { pkg: s.pkg, kx: Math.sign(o.x - i.x) || 1, ky: Math.sign(o.y - i.y) || 1, kf: 80, boss: !0 }));
    },
    coneHit(e, a, s) {
      const i = e.boss,
        o = i.e,
        d = ve.G.player,
        m = o.x,
        R = o.y - 20,
        v = dist(m, R, d.x, d.y - 6),
        f = Math.atan2(d.y - 6 - R, d.x - m);
      (ve.Fx.steam(m + Math.cos(a.a) * 60, R + Math.sin(a.a) * 60, 5, 30),
        ve.Audio.play("steam", 0.15),
        v < a.range &&
          Math.abs(hl(f, a.a)) < a.half &&
          ve.hurtPlayer(s.dmg, { pkg: s.pkg, steam: !0, kx: Math.cos(a.a), ky: Math.sin(a.a), kf: 110, boss: !0 }));
    },
    summon(e) {
      const a = e.boss,
        s = a.def,
        i = ve.G,
        o = i.enemies.filter((m) => m.helper && !m.dead).length,
        d = Math.min(s.helper.perSummon, s.helper.cap - o);
      for (let m = 0; m < d; m++)
        (a.helperSeq++,
          ve.spawnHelper(s.helper.short, a.e.x + 36 * (m % 2 ? 1 : -1) * Math.ceil((m + 1) / 2), a.e.y + 20, `${a.e.id}#h${a.helperSeq}`, s.helper.hpMul || 1));
    },
    onDeath(e) {
      const a = e.boss;
      if (!a || a.state === "dead") return;
      const s = ve.G,
        i = s.world;
      ((a.state = "dead"),
        (a.atk = null),
        i.gates.exit.forEach((o) => {
          i.block[o] = 0;
        }),
        s.enemies.forEach((o) => {
          o.helper && !o.dead && ((o.dead = !0), (o.deadT = 0.3), (o.hp = 0));
        }),
        (e.stats.bossKill = !0),
        (e.stats.bossTime = (a.def.time || CONFIG.bossArenaTime) - a.time),
        (e.stats.bossDmg = e.stats.playerDmg - (a.dmg0 || 0)),
        ve.Fx.shake(9),
        ve.Fx.text(a.e.x, a.e.y - 70, ve.T("bossDefeated"), "#ffd166", 15, 2),
        ve.Bus.emit("BOSS_DEFEATED", { id: a.e.id, time: e.stats.bossTime }));
    },
  };
