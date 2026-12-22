import { TT } from "../render/facade.js";
import { CHAPTERS, rt } from "../data/chapters.js";
import { CONFIG, Nr, bi, da } from "../data/world.js";
import { getPackage } from "../data/orders.js";
import { COLS, Ga, TAU, TILE, clamp, ct, dist, dist2, lerp } from "./util.js";
import { ENEMIES, ENEMY_BY_SHORT } from "../data/enemies.js";
import { EQUIP } from "../data/progress.js";
import { Save } from "./save.js";
import { Bus, GS, View } from "./state.js";
import { br } from "./modes.js";
import { Zi } from "./platform.js";
import { Audio } from "./audio.js";
import { Input } from "./input.js";
import { Qi, txt } from "./i18n.js";
import { OrderMeter } from "./order-meter.js";
import { Nav } from "./nav.js";
import { BossMgr } from "./boss-ai.js";
import { Ai, Er, Fx, ba } from "./fx.js";
import { MapBuilder } from "./world.js";
import { Progression } from "./progression.js";
import { El, Pi, SkillMgr } from "./skills.js";

export const Game = (() => {
    const e = [];
    let a = 0;
    function s(n) {
      Save.data.tutorial[n] || e.includes(n) || ((Save.data.tutorial[n] = !0), Save.write(), e.push(n));
    }
    function i(n) {
      const c = document.getElementById("hint");
      if (a > 0) {
        ((a -= n), a <= 0 && c.classList.remove("show"));
        return;
      }
      e.length && GS.run && !GS.run.ended && ((c.textContent = txt(e.shift())), c.classList.add("show"), (a = 3.8));
    }
    function o() {
      ((e.length = 0), (a = 0));
      const n = document.getElementById("hint");
      n && n.classList.remove("show");
    }
    function d(n) {
      const c = Save.data,
        u = Ai("campaign", n.ep, n.local);
      return (
        (c.mysteries = c.mysteries || {}),
        c.mysteries[u] ||
          ((c.mysteries[u] = { attempt: (c.mysteryAttempts = (c.mysteryAttempts || 0) + 1), rule: null }),
          (c.mysteries[u].rule = Qi(u, c.mysteries[u].attempt, n)),
          Save.write()),
        c.mysteries[u].rule
      );
    }
    function m(n, c = {}) {
      const u = CHAPTERS[n - 1],
        k = Save.data,
        C = c.mode || "campaign",
        I = Object.assign({}, bi, c.mm || {});
      (k.runCounter++, k.stats.runs++, Save.write());
      const G = c.seed != null ? c.seed >>> 0 : (ct(u.id) ^ Math.imul(k.runCounter, 2654435761)) >>> 0,
        K = c.pkg || u.pkg,
        X = getPackage(K).rule === "mystery" ? c.mysteryRule || (C === "campaign" ? d(u) : Qi(Ai(C, u.ep, u.local), 1 + (G % 997), u)) : null,
        se = c.variants === !1 ? MapBuilder.build(u) : MapBuilder.build(u, Array.isArray(c.variants) ? { variants: c.variants } : { seed: G, nm: !!c.nm });
      GS.world = se;
      const re = (GS.run = {
          id: Date.now().toString(36) + "_" + k.runCounter,
          ch: u,
          n,
          pkg: OrderMeter.effective(K, X),
          mysteryRule: X,
          dropIdx: 0,
          configVersion: CONFIG.version,
          seq: k.runCounter,
          garage: c.noGarage ? Object.fromEntries(Object.keys(k.garage).map((xe) => [xe, 0])) : Object.assign({}, k.garage),
          mode: C,
          mm: I,
          nm: !!c.nm,
          ctx: c.ctx || null,
          startPicks: c.picks != null ? c.picks : u.picks,
          noLevelPicks: !!c.noLevelPicks,
          steam: Object.assign({}, u.steam, { idle: u.steam.idle * I.steamIdle }),
          rng: Ga(G),
          crng: Ga((G ^ 2654435769) >>> 0),
          srng: Ga((G ^ 2246822507) >>> 0),
          seed: G,
          state: "intro",
          paused: !1,
          time: 0,
          timer: Math.round(u.timer * I.timer),
          picked: !1,
          ended: !1,
          success: !1,
          reason: null,
          endT: 0,
          skills: [],
          evos: [],
          mods: SkillMgr.compute([], []),
          picksLeft: u.picks,
          pickIdx: 0,
          pickTotal: u.picks,
          pickKind: "start",
          offer: [],
          rerolls: 1,
          pendingPicks: 0,
          settled: null,
          seenTypes: {},
          xp: 0,
          level: 1,
          xpPlan: El(u, se),
          segSeen: {},
          riskyXp: !1,
          xpLog: { route: 0, cp: 0, combat: 0, risky: 0, drop: 0 },
          shots: 0,
          procT: 0,
          procN: 0,
          thunderCd: 0,
          turboT: 0,
          turboCd: 0,
          cpBoostT: 0,
          guardCd: 0,
          stats: {
            kills: 0,
            eliteKills: 0,
            steamHits: 0,
            playerDmg: 0,
            pkgDmg: 0,
            impacts: 0,
            risky: !1,
            healUsed: !1,
            minDist: se.pathLen,
            time: 0,
            pkgPct: 1,
            drops: 0,
            dropsTotal: se.drops.length,
            bossKill: !1,
          },
        }),
        Oe = se.start;
      ((GS.player = {
        x: Oe.x,
        y: Oe.y,
        half: 7,
        vx: 0,
        vy: 0,
        kbx: 0,
        kby: 0,
        hp: 100,
        maxHp: 100,
        pkgHp: re.pkg.hp,
        pkgMax: re.pkg.hp,
        dir: 1,
        walkT: 0,
        moving: !1,
        inv: 0,
        pkgInv: 0,
        flash: 0,
        pkgFlash: 0,
        fireCd: 0,
        shootT: 0,
        target: null,
        retarget: 0,
        aimA: -Math.PI / 2,
        noDmgT: 0,
        range: ba.range,
        shield: !1,
        shieldCd: 0,
        slowed: !1,
        onSpill: !1,
        impactCd: 0,
        cartCd: 0,
        shortcut: !1,
        speedNow: 0,
        stats: {},
      }),
        h(),
        (GS.player.hp = GS.player.maxHp),
        (GS.player.pkgHp = GS.player.pkgMax));
      const Ge = c.carry;
      if (
        ((Ge || c.skills) &&
          ((re.skills = (Ge ? Ge.skills : []).concat(c.skills || []).slice()),
          (re.evos = Ge ? Ge.evos.slice() : []),
          Ge && ((re.level = Ge.level || 1), (re.xp = Ge.xp || 0)),
          (re.mods = SkillMgr.compute(re.skills, re.evos)),
          h(),
          re.skills.includes("time_extension") && (re.timer += 8),
          re.skills.includes("second_choice") && (re.rerolls += 1),
          re.mods.shieldCd && (re.skills.includes("emergency_shield") || re.evos.includes("guardian_protocol")) && (GS.player.shield = !0),
          (GS.player.hp = Math.max(1, Math.round(GS.player.maxHp * (Ge && Ge.hpFrac != null ? Ge.hpFrac : 1)))),
          (GS.player.pkgHp = GS.player.pkgMax)),
        I.freeSkill === "elem" && !re.skills.some((xe) => ["electric_card", "frozen_payment", "burning_receipt", "toxic_payment"].includes(xe)))
      ) {
        const xe = ["electric_card", "frozen_payment", "burning_receipt", "toxic_payment"][Math.floor(re.crng.next() * 4)];
        (re.skills.push(xe), (re.mods = SkillMgr.compute(re.skills, re.evos)));
        const ca = GS.player.hp;
        (h(), (GS.player.hp = Math.min(ca, GS.player.maxHp)), (re.freeSkill = xe));
      }
      ((GS.enemies = []), f(se, re), OrderMeter.init(re), BossMgr.setup(re, se), c.startAt === "arena" && se.arena && v(re, se));
      const Fe = re.steam.idle + u.steam.warn + u.steam.active + 0.35;
      return (
        (GS.jets = se.jets.map((xe) => Object.assign({}, xe, { t: re.rng.range(0, Fe), per: Fe, ph: "idle", cyc: 0, hit: !1 }))),
        (GS.grates = se.grates.map((xe) => Object.assign({}, xe, { t: re.rng.range(0, Fe), per: Fe, ph: "idle", cyc: 0, hit: !1 }))),
        (GS.carts = se.carts.map((xe) => ({ x: xe.x, y: xe.y, minX: xe.minX, maxX: xe.maxX, vx: (re.rng.next() < 0.5 ? -1 : 1) * 52 * I.cart, hw: 20, hh: 8 }))),
        (GS.proj = []),
        (GS.eproj = []),
        (GS.lobs = []),
        (GS.puddles = []),
        (GS.zones = []),
        (GS.parts = []),
        (GS.floats = []),
        (GS.bolts = []),
        (GS.enemyField = new Int16Array(se.rows * COLS)),
        (GS.navT = 0),
        (GS.cam.y = clamp(GS.player.y - View.h * 0.6, 0, Math.max(0, se.h - View.h))),
        (GS.cam.shake = 0),
        o(),
        Input.reset(),
        re
      );
    }
    function R(n, c) {
      if (c.espd === 1) return n;
      const u = Object.create(n);
      return ((u.speed = n.speed * c.espd), u);
    }
    function v(n, c) {
      const u = GS.player,
        k = c.arena,
        C = k.bottom + CONFIG.modes.bossRush.startTiles * TILE;
      ((u.x = k.cx),
        (u.y = Math.min(c.h - TILE, C)),
        Nav.unstick(u, !1),
        (GS.enemies = GS.enemies.filter((I) => I.boss || I.y < k.bottom - TILE)),
        GS.enemies.forEach((I, G) => {
          I.idx = G;
        }),
        c.heals.forEach((I) => {
          I.used = !0;
        }),
        c.checkpoint && (c.checkpoint.used = !0),
        (n.picked = !0),
        (n.arenaStart = !0),
        (n.stats.minDist = Nav.fieldAt(c.dropField, u.x, u.y)));
    }
    function f(n, c) {
      const u = c.rng,
        k = c.ch.tier;
      n.segs.forEach((C) => {
        if (!C.enemies.length) return;
        const I = u.shuffle(C.slots.slice()),
          G = u.shuffle(C.eslots.slice()),
          K = u.shuffle(C.floor.filter((re) => Nav.tileAt(re.c, re.r) === TT.FLOOR && !Nav.blocked(re.x, re.y, 10, !0)));
        let W = null;
        const X = c.mm;
        let se = C.enemies;
        if (X.extra > 0) {
          const re = Math.max(1, Math.round(1 / X.extra));
          let Oe = 0;
          ((se = []),
            C.enemies.forEach((Ge) => {
              (se.push(Ge), !ENEMIES[ENEMY_BY_SHORT[Ge]].elite && Oe++ % re === re - 1 && se.push(Ge));
            }));
        }
        se.forEach((re) => {
          const Oe = ENEMY_BY_SHORT[re],
            Ge = ENEMIES[Oe],
            Fe = R(Ge, X);
          let xe;
          if (Fe.elite && G.length) xe = G.shift();
          else if (re === "SS" && W) {
            xe = null;
            for (let gt = 0; gt < 12 && !xe; gt++) {
              const ys = u.range(0, TAU),
                Ss = u.range(14, 28),
                bs = W.x + Math.cos(ys) * Ss,
                Rs = W.y + Math.sin(ys) * Ss;
              Nav.blocked(bs, Rs, Fe.half + 1, !0) || (xe = { x: bs, y: Rs });
            }
            xe || (xe = I.shift() || K.shift());
          } else xe = I.shift() || G.shift() || K.shift();
          xe || (xe = { x: C.floor[0].x, y: C.floor[0].y });
          const ca = xe.x + u.range(-4, 4),
            ka = xe.y + u.range(-4, 4);
          re === "SS" && !W && (W = { x: ca, y: ka });
          const za = Math.round(Fe.hp[k] * X.ehp * (Fe.elite ? X.eliteHp : 1)),
            ze = {
              idx: GS.enemies.length,
              id: Oe,
              d: Fe,
              sh: re,
              ai: Fe.ai,
              x: ca,
              y: ka,
              half: Fe.half,
              hp: za,
              maxHp: za,
              home: { x: ca, y: ka },
              active: !1,
              state: Fe.ai === "mimic" ? "dormant" : "idle",
              t: 0,
              cd: u.range(0.3, 1),
              ccd: u.range(1, 2.5),
              mcd: 1,
              dirx: 0,
              diry: 1,
              face: 1,
              flash: 0,
              slowT: 0,
              burn: null,
              poison: null,
              dotT: 0,
              vuln: 0,
              dead: !1,
              deadT: 0,
              anim: u.range(0, 4),
              shots: 0,
              stuck: 0,
              wob: u.range(0, TAU),
              lx: 0,
              ly: 0,
              jz: 0,
              steamCyc: -1,
              seen: !1,
            };
          (Nav.blocked(ze.x, ze.y, ze.half, !0) && Nav.unstick(ze, !0), (ze.home.x = ze.x), (ze.home.y = ze.y), GS.enemies.push(ze));
        });
      });
    }
    const S = { dr: 0.8, intervalFloor: 0.12, crit: 1, speedMul: 1.75, procPerWindow: 14, procWindow: 0.5, maxBurning: 6 };
    function y() {
      const n = GS.run;
      return n.procN >= S.procPerWindow ? !1 : (n.procN++, !0);
    }
    function M(n, c, u, k, C, I = 6) {
      let G = 0;
      for (const K of V(n, c, u, C)) {
        if (G++ >= I) break;
        O(K, k, { proc: !0 });
      }
    }
    function t(n, c) {
      const u = GS.run;
      if (!(!u || u.ended || n <= 0))
        for (n *= u.mods.xpMul, u.xp += n, u.xpLog[c] += n; u.xp >= Pi - 1e-6; ) {
          ((u.xp = Math.max(0, u.xp - Pi)), u.level++, u.noLevelPicks || u.pendingPicks++);
          const k = GS.player;
          (Fx.text(k.x, k.y - 44, txt("runLevelUp", u.level), "#7fe1ff", 12, 1.3), Fx.ring(k.x, k.y - 10, "#7fe1ff", 44), Audio.play("checkpoint"));
        }
    }
    function l(n, c, u, k, C = 1) {
      const I = R(ENEMIES[ENEMY_BY_SHORT[n]], GS.run.mm),
        G = Math.round(I.hp[GS.run.ch.tier] * C * GS.run.mm.ehp),
        K = {
          idx: GS.enemies.length,
          uid: k,
          helper: !0,
          id: I.id,
          d: I,
          sh: n,
          ai: I.ai,
          x: c,
          y: u,
          half: I.half,
          hp: G,
          maxHp: G,
          home: { x: c, y: u },
          active: !0,
          state: "chase",
          t: 0,
          cd: 0.6,
          ccd: 2,
          mcd: 1,
          dirx: 0,
          diry: 1,
          face: 1,
          flash: 0,
          slowT: 0,
          burn: null,
          poison: null,
          dotT: 0,
          vuln: 0,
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
          seen: !0,
        };
      (Nav.blocked(K.x, K.y, K.half, !0) && Nav.unstick(K, !0), GS.enemies.push(K), Fx.ring(c, u - 6, "#fffaf2", 24));
    }
    function h() {
      const n = GS.player,
        c = GS.run.garage || Save.data.garage,
        u = GS.run.mods,
        k = GS.run.pkg;
      ((n.maxHp = Math.round(ba.hp * (1 + EQUIP.helmet.per * c.helmet)) + 25 * u.helmet + u.hpAdd),
        (n.dmg = ba.dmg * (1 + EQUIP.pos.per * c.pos) * u.dmgMul),
        (n.interval = Math.max(S.intervalFloor, ((ba.interval / (1 + 0.25 * u.rapid)) * u.intervalMul) / (1 + EQUIP.battery.per * c.battery))),
        (n.pkgMax = Math.round(k.hp * (1 + EQUIP.bag.per * c.bag))),
        (n.slipMul = 1 - EQUIP.tires.per * c.tires),
        (n.impactGarage = 1 - EQUIP.brakes.per * c.brakes),
        (n.range = ba.range * u.rangeMul));
      const C = ba.speed * (1 + EQUIP.motor.per * c.motor) * k.speedMul;
      ((n.speedCap = C * S.speedMul),
        (n.speed = Math.min(n.speedCap, C * (1 + 0.1 * u.express) * u.speedMul)),
        (n.dr = Math.min(S.dr, EQUIP.jacket.per * c.jacket + u.drAdd)),
        (n.critC = Math.min(S.crit, ba.critChance + u.critC)),
        (n.critM = ba.critMul + u.critM));
      const I = GS.run.mm;
      I &&
        ((n.maxHp = Math.max(1, Math.round(n.maxHp * I.php))),
        (n.dmg *= I.pdmg),
        (n.interval = Math.max(S.intervalFloor, n.interval * I.interval)),
        (n.range *= I.range),
        (n.speed *= I.pspd),
        (n.speedCap *= I.pspd),
        (n.pkgMax = Math.max(1, Math.round(n.pkgMax * I.pkgHp))),
        (n.slipMul *= I.slip),
        (n.critC = Math.min(S.crit, n.critC + I.crit)));
    }
    function b(n, c = {}) {
      const u = GS.player,
        k = GS.run;
      if (k.ended || !k.picked) return !1;
      {
        const I = c.steam || c.haz || c.impact ? k.mm.haz : k.mm.edmg;
        I !== 1 && ((n *= I), c.pkg && (c = Object.assign({}, c, { pkg: c.pkg * I })));
      }
      if (u.shield && (n > 0 || c.pkg > 0))
        return (
          (u.shield = !1),
          (u.shieldCd = k.mods.shieldCd),
          (u.noDmgT = 0),
          Fx.ring(u.x, u.y - 8, "#9fd8ff", 30),
          Fx.text(u.x, u.y - 26, "KALKAN", "#9fd8ff", 9),
          Audio.play("shield"),
          (u.inv = 0.4),
          !1
        );
      let C = !1;
      if (n > 0 && u.inv <= 0) {
        let I = u.dr;
        k.mods.lastStand && u.hp < u.maxHp * 0.25 && (I = Math.min(S.dr, I + k.mods.lastStand));
        const G = Math.max(1, Math.round(n * (1 - I)));
        if (
          ((u.noDmgT = 0),
          (u.hp = Math.max(0, u.hp - G)),
          (u.inv = ba.invuln),
          (u.flash = 0.12),
          (k.stats.playerDmg += G),
          (C = !0),
          Fx.text(u.x, u.y - 24, "-" + G, "#ff6b5a", 11),
          Audio.play("hurt"),
          Er.buzz(40),
          Fx.shake(n >= 15 ? 5 : 2.5),
          c.kf)
        ) {
          const K = c.kf * k.mods.kbMul;
          ((u.kbx += c.kx * K), (u.kby += c.ky * K));
        }
        k.mods.guardian &&
          !u.shield &&
          k.guardCd <= 0 &&
          u.hp > 0 &&
          u.hp < u.maxHp * 0.35 &&
          ((u.shield = !0), (k.guardCd = 12), Fx.ring(u.x, u.y - 8, "#9fd8ff", 40));
      }
      if (c.pkg > 0 && u.pkgInv <= 0) {
        let I = c.pkg * k.pkg.hazardMul * k.mods.pkgMul * (k.pkg.pkgDmgMul || 1) * k.mm.pkgDmg;
        (c.steam && (I *= k.mods.steamPkgMul),
          c.impact && k.mods.balance && (I *= 0.5),
          c.impact && (I *= k.mods.impactPkgMul * u.impactGarage),
          (I = Math.max(1, Math.round(I))),
          (u.pkgHp = Math.max(0, u.pkgHp - I)),
          (u.pkgInv = 0.4),
          (u.pkgFlash = 0.35),
          (k.stats.pkgDmg += I),
          (C = !0),
          Fx.text(u.x + 8, u.y - 34, "-" + I, "#ffb347", 10, 0.9, "pkg"),
          Audio.play("pkg"),
          Fx.burst(u.x, u.y - 14, "#d9a36a", 6, 60, 2),
          k.n <= 3 && s("tut_pkg"));
      }
      return (C && c.steam && (k.stats.steamHits++, OrderMeter.event(k, "steam")), C && c.impact ? OrderMeter.event(k, "impact") : C && c.kf && OrderMeter.event(k, "knock"), C);
    }
    function T(n) {
      const c = GS.player,
        u = Math.min(c.maxHp - c.hp, n);
      u > 0 && ((c.hp += u), Fx.text(c.x, c.y - 26, "+" + Math.round(u), "#5fd3b4", 11));
    }
    function O(n, c, u = {}) {
      if (n.dead) return;
      if (n.boss && (n.invuln > 0 || !GS.run.boss || GS.run.boss.state !== "fight")) {
        !u.dot && !u.proc && Fx.text(n.x, n.y - n.d.h * 0.8, txt("immune"), "#bfe9ff", 9, 0.5);
        return;
      }
      const k = GS.player,
        C = GS.run,
        I = C.mods;
      let G = !1;
      if (
        (u.canCrit && C.crng.next() < k.critC && ((c *= k.critM), (G = !0)),
        n.vuln > 0 && (c *= 1.5),
        !u.dot &&
          (n.d.elite && (c *= I.eliteMul),
          n.d.role === "Boss" && (c *= I.bossMul * ((GS.run.boss.def.armor || [])[GS.run.boss.phase] ?? 1)),
          I.execute && n.hp < n.maxHp * 0.25 && (c *= 1 + I.execute),
          u.range && u.travel != null))
      ) {
        const K = u.travel / u.range;
        (I.pointBlank && K <= 0.35 && (c *= 1.25), I.longDist && K >= 0.65 && (c *= 1.25));
      }
      if (
        (I.slowedBonus && n.slowT > 0 && (c *= 1 + I.slowedBonus),
        I.corrode && n.poison && (c *= 1 + I.corrode),
        n.acid && (c *= 1 + 0.05 * n.acid),
        (c = Math.max(1, Math.round(c))),
        (n.hp -= c),
        (n.flash = 0.09),
        !n.active && n.state !== "dormant" && !u.noAggro && ee(n),
        Fx.text(n.x, n.y - n.d.h * 0.7, c, G ? "#ffd166" : u.proc ? "#bfe9ff" : "#ffffff", G ? 12 : 9, 0.6),
        G ? Audio.play("crit") : Audio.play("hit", 0.05),
        u.primary && !u.proc)
      ) {
        const K = u.base || c,
          W = n.d.role === "Boss";
        if ((I.acid && (n.acid = Math.min(5, (n.acid || 0) + 1)), I.knock && u.kx != null && !W && !n.dead)) {
          const se = 14 * (n.d.elite ? 0.5 : 1);
          Nav.move(n, u.kx * se, u.ky * se, !0);
        }
        const X = I.elem;
        if (X === "electric" && C.crng.next() < 0.35 * (u.bounced ? 0.5 : 1)) {
          let se = 0;
          for (const re of V(n.x, n.y, 85, n)) {
            if (se >= 2) break;
            Nav.los(n.x, n.y, re.x, re.y) && (Fx.bolt(n.x, n.y - 8, re.x, re.y - 8), O(re, K * 0.45 * I.chainMul, { proc: !0 }), se++);
          }
          se && Audio.play("zap");
        } else if (X === "frozen") {
          const se = n.slowT > 0 && n.slowMul < I.slowMul;
          ((n.slowT = Math.max(n.slowT, 1.6 * I.slowDur * (W ? 0.5 : 1))), se || (n.slowMul = I.slowMul));
        } else
          X === "burn"
            ? (n.burn = { t: 2, dps: ((K * 0.8) / 2) * (G && I.critBurn ? 2 : 1) * (W ? 0.5 : 1) })
            : X === "toxic" && (n.poison = { t: I.poisonDur, dps: ((K * 1.2) / 4) * (W ? 0.5 : 1) });
        if (
          (u.pierce && I.pierceFreeze && ((n.slowT = 2.4 * I.slowDur * (W ? 0.5 : 1)), (n.slowMul = W ? 0.55 : 0.3)),
          I.thunder &&
            C.thunderCd <= 0 &&
            C.crng.next() < I.thunder.ch &&
            y() &&
            ((C.thunderCd = I.thunder.cd),
            Fx.bolt(n.x + 6, n.y - 90, n.x, n.y - 8),
            Fx.ring(n.x, n.y - 6, "#ffe14d", I.thunder.r),
            Audio.play("zap"),
            O(n, K * I.thunder.mul, { proc: !0 }),
            M(n.x, n.y, I.thunder.r, K * I.thunder.mul, n)),
          I.explode && y() && (Fx.ring(n.x, n.y - 6, "#ff9a3c", 26), M(n.x, n.y, 26, K * 0.4, n)),
          u.atomic && y() && (Fx.ring(n.x, n.y - 6, "#ff5a2c", 60, 0.6), Fx.shake(4), Audio.play("slam"), M(n.x, n.y, 60, K * 1.5, n, 8)),
          u.bounced && I.bounceChain && y())
        ) {
          const se = V(n.x, n.y, 85, n).find((re) => Nav.los(n.x, n.y, re.x, re.y));
          se && (Fx.bolt(n.x, n.y - 8, se.x, se.y - 8), O(se, K * 0.45 * I.chainMul, { proc: !0 }));
        }
      }
      n.hp <= 0 && Z(n);
    }
    function V(n, c, u, k) {
      const C = [];
      for (const I of GS.enemies) !I.dead && I !== k && I.state !== "dormant" && dist2(n, c, I.x, I.y) < u * u && C.push(I);
      return (C.sort((I, G) => dist2(n, c, I.x, I.y) - dist2(n, c, G.x, G.y)), C);
    }
    function Z(n) {
      ((n.dead = !0), (n.deadT = 0.35), (n.hp = 0));
      const c = GS.run;
      if (n.helper) {
        (Fx.burst(n.x, n.y - n.d.h * 0.4, "#fffaf2", 10, 80, 2), Audio.play("kill"), GS.player.target === n && (GS.player.target = null));
        return;
      }
      if (n.boss) {
        const I = Save.data.book[n.id];
        (I && I.def++,
          c.stats.kills++,
          Fx.burst(n.x, n.y - 40, "#fff1dc", 40, 180, 3.5),
          Fx.ring(n.x, n.y - 30, "#ffd166", 110, 1),
          Audio.play("win"),
          GS.player.target === n && (GS.player.target = null),
          BossMgr.onDeath(c));
        return;
      }
      (c.stats.kills++, n.d.elite && c.stats.eliteKills++);
      const u = Save.data.book[n.id];
      u && u.def++;
      const k =
        { BB: "#6b3b1f", SS: "#fffaf2", LI: "#e9cfa6", BG: "#6fae4c", DC: "#5a3524", MM: "#f1ebdf", CD: "#fffaf0", GK: "#9aa3ad", SJ: "#c27a3a" }[n.sh] ||
        (n.d.prof && n.d.prof.col) ||
        "#fff1dc";
      (Fx.burst(n.x, n.y - n.d.h * 0.4, k, n.d.elite ? 26 : 12, n.d.elite ? 140 : 90, n.d.elite ? 3 : 2.2),
        Fx.ring(n.x, n.y - n.d.h * 0.4, "#fff1dc", n.d.elite ? 50 : 24),
        Audio.play("kill"),
        n.d.elite && (Fx.shake(6), Fx.text(n.x, n.y - 50, "ELİT YENİLDİ!", "#ffd166", 13, 1.4)),
        c.mods.cashback && GS.run.crng.next() < 0.25 && T(6),
        GS.player.target === n && (GS.player.target = null),
        t(c.xpPlan.killUnit * (n.d.elite ? 3 : 1), "combat"));
      const C = c.mods;
      if (
        (C.flameBurst &&
          n.burn &&
          y() &&
          (Fx.ring(n.x, n.y - 6, "#ff7b3a", 36), Fx.burst(n.x, n.y - 8, "#ff7b3a", 10, 90, 2.2), M(n.x, n.y, 36, GS.player.dmg, n)),
        C.venom && n.poison && y())
      ) {
        let I = 0;
        for (const G of V(n.x, n.y, 60, n)) {
          if (I++ >= C.venom) break;
          ((G.poison = { t: C.poisonDur, dps: n.poison.dps }), Fx.bolt(n.x, n.y - 6, G.x, G.y - 6));
        }
      }
    }
    function ee(n, c) {
      if (((n.active = !0), (n.state === "idle" || n.state === "return") && ((n.state = "chase"), (n.t = 0)), !n.seen)) {
        n.seen = !0;
        const u = Save.data.book[n.id];
        if (u) {
          const k = !u.seen;
          ((u.seen = !0), u.enc++, k && (Save.write(), Bus.emit("discover", n.id)));
        }
      }
      n.d.elite && s("tut_elite");
    }
    function ce() {
      const n = GS.run;
      return n.picked ? Math.max(0, 1 - n.time / n.timer) : 1;
    }
    function Q(n) {
      const c = GS.player,
        u = GS.run,
        k = u.mods,
        C = u.state === "play" ? Input.vec() : { x: 0, y: 0 },
        I = Math.hypot(C.x, C.y);
      c.moving = I > 0.08;
      let G = c.speed;
      if ((k.lastMinute && u.picked && ce() < 0.3 && (G *= 1.25), (c.shortcut = !1), k.shortcut && c.moving)) {
        const ze = Nav.flowDir(u.picked ? GS.world.dropField : GS.world.pickField, c.x, c.y);
        ze && (C.x * ze.x + C.y * ze.y) / I > 0.6 && ((G *= 1.14), (c.shortcut = !0));
      }
      c.slowed = !1;
      for (const ze of GS.puddles)
        if (dist2(c.x, c.y, ze.x, ze.y) < ze.r * ze.r) {
          c.slowed = !0;
          break;
        }
      if (((c.slowT = (c.slowT || 0) - n) > 0 && (c.slowed = !0), c.poisonT > 0 && u.picked)) {
        c.poisonT -= n;
        const ze = Math.min(c.hp, 2.5 * n);
        ((c.hp -= ze), (u.stats.playerDmg += ze));
      }
      (c.slowed && (G *= 1 - 0.45 * (1 - k.slowResist)),
        k.turbo &&
          u.picked &&
          (c.moving && (c.noDmgT += n),
          u.turboCd > 0 && (u.turboCd -= n),
          c.noDmgT >= 5 && u.turboCd <= 0 && ((u.turboT = 2), (u.turboCd = 10), (c.noDmgT = 0), Fx.text(c.x, c.y - 30, "TURBO", "#7fe1ff", 10))),
        u.turboT > 0 && ((u.turboT -= n), (G *= 1.2)),
        u.cpBoostT > 0 && ((u.cpBoostT -= n), (G *= 1.2)),
        k.finalSprint && u.picked && GS.world.rowSeg[clamp(Math.floor(c.y / TILE), 0, GS.world.rows - 1)] <= 1 && (G *= 1.15),
        (G = Math.min(G, c.speedCap)),
        (c.speedNow = G));
      const K = Nav.tileAt(Math.floor(c.x / TILE), Math.floor(c.y / TILE)),
        W = (da[GS.world.ch.ep] && da[GS.world.ch.ep].theme.spillMode) || "slick",
        X = CONFIG.floorHaz[W],
        se = c.onSpillTile;
      if (
        ((c.onSpillTile = K === TT.SPILL),
        (c.onSpill = c.onSpillTile && (W === "slick" || !!(X && X.slide))),
        (c.floorHaz = c.onSpillTile && X ? W : null),
        c.onSpillTile && !se && u.picked && s(W === "slick" ? "tut_spill" : "tut_floor_" + W),
        c.floorHaz && X.speed && ((G *= 1 - (1 - X.speed) * (1 - k.slowResist)), (c.speedNow = G)),
        c.floorHaz && X.boost && ((G *= X.boost), (c.speedNow = G)),
        c.floorHaz && X.dps && u.picked && ((c.burnT = (c.burnT || 0) - n), c.burnT <= 0))
      ) {
        c.burnT = 0.5;
        const ze = Math.min(c.hp, X.dps * 0.5 * (1 - c.dr));
        ((c.hp -= ze),
          (u.stats.playerDmg += ze),
          (u.stats.hazHits = (u.stats.hazHits || 0) + 1),
          (c.flash = 0.06),
          Fx.burst(c.x, c.y - 4, W === "salsa" ? "#e5533d" : "#ff8a3a", 3, 40, 1.2));
      }
      let re = 18 / u.mm.slip;
      c.onSpill
        ? (re = Math.min(18, (1.7 * (k.brake ? 4 : 1) * (k.balance ? 1.6 : 1)) / (k.slickMul * c.slipMul)) * ((c.floorHaz && X.slide) || 1))
        : c.floorHaz === "mud" && (re = Math.min(18, (X.acc * (k.brake ? 2 : 1) * (k.balance ? 1.3 : 1)) / (k.slickMul * c.slipMul)));
      const Oe = Math.min(1, re * n);
      ((c.vx += (C.x * G - c.vx) * Oe), (c.vy += (C.y * G - c.vy) * Oe));
      const Ge = Math.exp(-9 * n);
      ((c.kbx *= Ge), (c.kby *= Ge));
      const Fe = c.vx + c.kbx,
        xe = c.vy + c.kby,
        ca = Nav.move(c, Fe * n, xe * n, !1, !0);
      c.impactCd -= n;
      const ka = c.speed * (u.pkg.ruleId === "FRAGILE_ORDER" ? 0.55 : 0.7) * (k.balance ? 1.3 : 1);
      (((ca.hx && Math.abs(Fe) > ka) || (ca.hy && Math.abs(xe) > ka)) &&
        ((c.onSpill || Math.hypot(c.kbx, c.kby) > 60) &&
          c.impactCd <= 0 &&
          u.picked &&
          ((c.impactCd = 0.9),
          u.stats.impacts++,
          b(0, { pkg: 4 * u.pkg.impactMul, impact: !0 }),
          Fx.burst(c.x + Math.sign(Fe) * 6, c.y - 6, "#fff1dc", 6, 70, 1.6),
          Audio.play("bump"),
          Fx.shake(2.5)),
        c.onSpill && (ca.hx && (c.vx *= -0.35), ca.hy && (c.vy *= -0.35))),
        c.moving
          ? (Math.abs(C.x) > Math.abs(C.y) * 1.1 ? (c.dir = C.x < 0 ? 2 : 3) : (c.dir = C.y < 0 ? 1 : 0), (c.walkT += n * (Math.hypot(c.vx, c.vy) / 100) * 9))
          : (c.walkT = 0));
      const za = Math.hypot(c.vx, c.vy);
      if (za > 25 && Math.random() < n * 9) {
        const ze = -c.vx / za,
          gt = -c.vy / za;
        Fx.part({
          x: c.x + ze * 14,
          y: c.y - 4 + gt * 10,
          vx: ze * 18 + (Math.random() - 0.5) * 10,
          vy: gt * 18 - 8,
          life: 0.45,
          max: 0.45,
          size: 2.5,
          color: "rgba(210,205,200,.55)",
          kind: "steam",
          drag: 1.5,
        });
      }
      (c.onSpill &&
        Math.hypot(c.vx, c.vy) > 30 &&
        Math.random() < n * 14 &&
        Fx.part({ x: c.x + (Math.random() - 0.5) * 8, y: c.y, vx: -c.vx * 0.2, vy: -c.vy * 0.2, life: 0.4, max: 0.4, size: 1.8, color: "#6b3a17" }),
        (c.inv -= n),
        (c.pkgInv -= n),
        (c.flash -= n),
        (c.pkgFlash -= n),
        (c.shootT -= n),
        (c.cartCd -= n),
        k.shield && !c.shield && ((c.shieldCd -= n), c.shieldCd <= 0 && ((c.shield = !0), Fx.ring(c.x, c.y - 8, "#9fd8ff", 24))));
    }
    function ne(n) {
      const c = n.range;
      let u = null,
        k = 1e9;
      for (const C of GS.enemies) {
        if (C.dead || C.state === "dormant" || C.jz > 4) continue;
        const I = dist(n.x, n.y, C.x, C.y);
        if (I > c) continue;
        const G = I - (C === n.target ? 6 : 0);
        (G < k || (G === k && u && C.idx < u.idx)) && Nav.los(n.x, n.y - 6, C.x, C.y - 6) && ((k = G), (u = C));
      }
      return u;
    }
    function le(n) {
      const c = GS.player,
        u = GS.run;
      if (u.state !== "play") return;
      ((c.fireCd -= n), (c.retarget -= n));
      const k = c.range,
        C = (K) => K && !K.dead && K.state !== "dormant" && K.jz <= 4 && dist2(c.x, c.y, K.x, K.y) < k * k && Nav.los(c.x, c.y - 6, K.x, K.y - 6);
      if ((c.target && !C(c.target) && (c.target = null), c.retarget <= 0 || !c.target)) {
        c.retarget = 0.1;
        const K = ne(c);
        (K && K !== c.target && u.n === 1 && u.picked && s("tut_auto"), (c.target = K));
      }
      c.target
        ? (c.aimA = Math.atan2(c.target.y - c.target.d.h * 0.35 - (c.y - 10), c.target.x - c.x))
        : c.moving && Math.hypot(c.vx, c.vy) > 20 && (c.aimA = Math.atan2(c.vy, c.vx));
      const I = Input.takeFireTap(),
        G = Input.fireHeld();
      u.picked && (I || G) && c.fireCd <= 0 && (be(), (c.fireCd = c.interval));
    }
    function be() {
      const n = GS.player,
        c = GS.run,
        u = c.mods,
        k = n.x,
        C = n.aimA,
        I = Nav.isSolidT(Nav.tileAt(Math.floor(k / TILE), Math.floor((n.y - 10) / TILE))) ? n.y - 2 : n.y - 10,
        G = ++c.shots;
      let K = 1,
        W = !1;
      (u.every5 && G % 5 === 0 && ((K *= u.every5), (W = u.atomic)), u.every3 && G % 3 === 0 && (K *= u.every3));
      const X = n.dmg * K;
      Ae(k, I, C, X, !0, W);
      for (let se = 1; se <= u.extra; se++) Ae(k, I, C + (se % 2 ? 1 : -1) * 0.13 * Math.ceil(se / 2), X * u.extraMul, !0);
      (u.barrage
        ? ([0.4, -0.4, 0.8, -0.8].forEach((se) => Ae(k, I, C + se, X * 0.6, !0)),
          G % 3 === 0 && (Ae(k, I, C + 1.15, X * 0.5, !0), Ae(k, I, C - 1.15, X * 0.5, !0)))
        : u.diag && (Ae(k, I, C + 0.62, X * 0.5, !0), Ae(k, I, C - 0.62, X * 0.5, !0)),
        (n.shootT = 0.12),
        Audio.play("fire", 0.06),
        (c.stats.shots = G),
        n.moving || (Math.abs(Math.cos(C)) > Math.abs(Math.sin(C)) ? (n.dir = Math.cos(C) < 0 ? 2 : 3) : (n.dir = Math.sin(C) < 0 ? 1 : 0)));
    }
    function Ae(n, c, u, k, C, I = !1) {
      if (GS.proj.length > (View.low ? 60 : 110)) return;
      const G = 340,
        K = GS.run.mods,
        W = GS.player.range;
      GS.proj.push({
        x: n,
        y: c,
        vx: Math.cos(u) * G,
        vy: Math.sin(u) * G,
        a: u,
        life: W / G + 0.12,
        range: W,
        travel: 0,
        dmg: k,
        base: k,
        primary: C,
        pierce: K.pierce,
        canPierce: K.pierce > 0,
        bounce: K.bounce,
        hit: [],
        bounced: !1,
        atomic: I,
      });
    }
    function Pe(n) {
      for (let u = GS.proj.length - 1; u >= 0; u--) {
        const k = GS.proj[u];
        k.life -= n;
        let C = k.life <= 0;
        const I = Math.ceil((Math.hypot(k.vx, k.vy) * n) / 6);
        for (let G = 0; G < I && !C; G++) {
          if (
            ((k.x += (k.vx * n) / I),
            (k.y += (k.vy * n) / I),
            (k.travel += (Math.hypot(k.vx, k.vy) * n) / I),
            Nav.isSolidT(Nav.tileAt(Math.floor(k.x / TILE), Math.floor(k.y / TILE))))
          ) {
            (Fx.burst(k.x, k.y, "#ffd166", 4, 50, 1.4, 0.25), (C = !0));
            break;
          }
          for (const K of GS.enemies) {
            if (K.dead || K.state === "dormant" || K.jz > 6 || k.hit.includes(K.idx)) continue;
            const W = K.y - K.d.h * 0.35;
            if (Math.abs(k.x - K.x) < K.half + 4 && Math.abs(k.y - W) < K.half + 6) {
              (k.hit.push(K.idx),
                O(K, k.dmg, {
                  primary: k.primary,
                  canCrit: !0,
                  base: k.base,
                  bounced: k.bounced,
                  travel: k.travel,
                  range: k.range,
                  kx: k.vx / 340,
                  ky: k.vy / 340,
                  pierce: k.canPierce,
                  atomic: k.atomic,
                }),
                (k.atomic = !1),
                Fx.burst(k.x, k.y, "#ffe9a8", 3, 60, 1.4, 0.2));
              const X = GS.run.mods;
              if (k.pierce > 0) (k.pierce--, (k.dmg *= X.pierceFall));
              else if (k.bounce > 0) {
                (k.bounce--, (k.bounced = !0), (k.dmg *= X.bounceFall), (k.travel = 0));
                const se = V(k.x, k.y, 130, null).find((re) => !k.hit.includes(re.idx) && Nav.los(k.x, k.y, re.x, re.y - 6));
                if (se) {
                  const re = Math.atan2(se.y - se.d.h * 0.35 - k.y, se.x - k.x);
                  ((k.vx = Math.cos(re) * 340), (k.vy = Math.sin(re) * 340), (k.a = re), (k.life = 0.5));
                } else C = !0;
              } else C = !0;
              break;
            }
          }
        }
        C && GS.proj.splice(u, 1);
      }
      const c = GS.player;
      for (let u = GS.eproj.length - 1; u >= 0; u--) {
        const k = GS.eproj[u];
        k.life -= n;
        let C = k.life <= 0;
        ((k.x += k.vx * n),
          (k.y += k.vy * n),
          Nav.isSolidT(Nav.tileAt(Math.floor(k.x / TILE), Math.floor(k.y / TILE)))
            ? (Fx.burst(k.x, k.y, "#7a4a28", 5, 50, 1.6, 0.3), (C = !0))
            : Math.abs(k.x - c.x) < c.half + k.r &&
              Math.abs(k.y - (c.y - 8)) < c.half + 4 + k.r &&
              (b(k.dmg, { kx: k.vx / 160, ky: k.vy / 160, kf: 60 }) && k.slow && (c.slowT = Math.max(c.slowT || 0, k.slow)),
              Fx.burst(k.x, k.y, k.col || "#7a4a28", 6, 60, 1.8, 0.3),
              (C = !0)),
          C && GS.eproj.splice(u, 1));
      }
    }
    function Te(n, c, u, k, C, I = !0) {
      let G = c - n.x,
        K = u - n.y;
      const W = Math.hypot(G, K);
      if (W < 0.5) return { hx: !1, hy: !1 };
      let X = null;
      (I && !Nav.los(n.x, n.y, c, u) && (X = Nav.flowDir(GS.enemyField, n.x, n.y)), X || (X = { x: G / W, y: K / W }));
      const se = k * (n.slowT > 0 ? n.slowMul || 0.55 : 1) * C;
      return ((n.dirx = X.x), (n.diry = X.y), Math.abs(X.x) > 0.15 && (n.face = X.x < 0 ? -1 : 1), Nav.move(n, X.x * se, X.y * se, !0));
    }
    function U(n, c, u, k, C) {
      const I = n.x - c,
        G = n.y - u,
        K = Math.hypot(I, G) || 1,
        W = k * (n.slowT > 0 ? n.slowMul || 0.55 : 1) * C;
      Nav.move(n, (I / K) * W, (G / K) * W, !0);
    }
    function H() {
      let n = 0;
      for (const c of GS.enemies) c.active && !c.dead && n++;
      return n;
    }
    function L(n) {
      const c = GS.player,
        u = GS.run,
        k = Nr[u.ch.tier];
      let C = H();
      const I = GS.cam.y - 160,
        G = GS.cam.y + View.h + 160;
      for (const W of GS.enemies) {
        if (W.dead) {
          W.deadT -= n;
          continue;
        }
        if (((W.anim += n * (W.state === "chase" ? 7 : 3)), (W.flash -= n), (W.slowT -= n), (W.vuln -= n), !u.picked || (!(W.y > I && W.y < G) && !W.active)))
          continue;
        if ((W.burn || W.poison) && ((W.dotT -= n), W.dotT <= 0)) {
          W.dotT = 0.5;
          let re = 0;
          if (
            (W.burn &&
              ((re += W.burn.dps * 0.5 * u.mods.dotMul),
              (W.burn.t -= 0.5),
              W.burn.t <= 0 && (W.burn = null),
              Fx.part({ x: W.x, y: W.y - 10, vy: -30, life: 0.4, max: 0.4, size: 2.5, color: "#ff7b3a" })),
            W.poison &&
              ((re += W.poison.dps * 0.5),
              (W.poison.t -= 0.5),
              W.poison.t <= 0 && (W.poison = null),
              Fx.part({ x: W.x, y: W.y - 10, vy: -20, life: 0.5, max: 0.5, size: 2.5, color: "#7ddc4a" })),
            re > 0 && O(W, re, { noAggro: !0, dot: !0, proc: !0 }),
            W.dead)
          )
            continue;
          if (
            u.mods.wildfire &&
            W.burn &&
            (W.wfT = (W.wfT || 0) - 0.5) <= 0 &&
            ((W.wfT = 1), GS.enemies.filter((Oe) => Oe.burn && !Oe.dead).length < S.maxBurning)
          ) {
            const Oe = V(W.x, W.y, 50, W).find((Ge) => !Ge.burn);
            Oe && ((Oe.burn = { t: 2, dps: W.burn.dps }), Fx.bolt(W.x, W.y - 6, Oe.x, Oe.y - 6));
          }
        }
        if (W.ai === "boss") {
          BossMgr.tickBoss(W, n);
          continue;
        }
        const se = dist(W.x, W.y, c.x, c.y);
        if (!W.active) {
          if (W.state === "dormant") {
            se < W.d.act && C < k + 1 && ((W.active = !0), (W.state = "alert"), (W.t = 0.55), C++, ee(W), Audio.play("leap"), u.n >= 8 && s("tut_mimic"));
            continue;
          }
          if (W.state === "return") {
            const re = Te(W, W.home.x, W.home.y, W.d.speed * 0.8, n, !1);
            (re.hx && re.hy && (W.stuck += n),
              (W.stuck > 1.5 || dist2(W.x, W.y, W.home.x, W.home.y) < 64) && ((W.state = "idle"), (W.stuck = 0), (W.home.x = W.x), (W.home.y = W.y)));
          }
          se < W.d.act && C < k && (se < W.d.act * 0.55 || Nav.los(W.x, W.y - 6, c.x, c.y - 6)) && (ee(W), C++);
          continue;
        }
        if ((dist(W.x, W.y, W.home.x, W.home.y) > W.d.leash || se > W.d.act * 2.4) && !["charge", "leap"].includes(W.state)) {
          ((W.active = !1), (W.state = "return"), C--);
          continue;
        }
        J[W.ai](W, n, se, c);
      }
      const K = GS.enemies.filter((W) => !W.dead && (W.active || W.state === "return"));
      for (let W = 0; W < K.length; W++) {
        const X = K[W];
        for (let se = W + 1; se < K.length; se++) {
          const re = K[se],
            Oe = X.half + re.half + 3,
            Ge = re.x - X.x,
            Fe = re.y - X.y,
            xe = Ge * Ge + Fe * Fe;
          if (xe < Oe * Oe && xe > 0.01) {
            const ca = Math.sqrt(xe),
              ka = (Oe - ca) * 0.5,
              za = Ge / ca,
              ze = Fe / ca;
            (Nav.move(X, -za * ka, -ze * ka, !0), Nav.move(re, za * ka, ze * ka, !0));
          }
        }
        if (X.state !== "charge" && X.state !== "leap") {
          const se = X.half + GS.player.half + 1,
            re = X.x - c.x,
            Oe = X.y - c.y,
            Ge = re * re + Oe * Oe;
          if (Ge < se * se && Ge > 0.01) {
            const Fe = Math.sqrt(Ge);
            Nav.move(X, (re / Fe) * (se - Fe), (Oe / Fe) * (se - Fe), !0);
          }
        }
      }
      GS.enemies = GS.enemies.filter((W) => !W.dead || W.deadT > 0);
    }
    const F = (n, c, u, k) => dist(c, u, GS.player.x, GS.player.y - 4) < k + GS.player.half,
      x = {
        latte: { col: "#f3e1c4", r: 22, dur: 4.5, hit: 4 },
        wasabi: { col: "#8ccf4d", r: 22, dur: 4, hit: 6, dot: 2 },
        lava: { col: "#ff7a3a", r: 22, dur: 3.5, hit: 7, dot: 4 },
        grease: { col: "#e0b060", r: 22, dur: 5, hit: 3 },
        soy: { col: "#5a3a20", r: 26, dur: 6, hit: 3 },
        tear: { col: "rgba(185,139,214,.9)", r: 34, dur: 4.5, hit: 2 },
        macaron: { col: "#ff9ec7", r: 18, dur: 2, hit: 8 },
        choco: { col: "#5a3420", r: 24, dur: 5, hit: 3 },
        caramel: { col: "#c88a3a", r: 26, dur: 5, hit: 0 },
        smoothie: { col: "#b26ad8", r: 30, dur: 5, hit: 4 },
        spore: { col: "rgba(150,200,60,.85)", r: 26, dur: 4, hit: 0, dot: 2 },
        kelp: { col: "#3f7a4a", r: 28, dur: 5, hit: 4 },
        ink: { col: "rgba(40,30,60,.85)", r: 32, dur: 4, hit: 2 },
        butter: { col: "#ffe08a", r: 24, dur: 5.5, hit: 5 },
        guac: { col: "#7fbf3a", r: 28, dur: 6, hit: 3 },
        boil: { col: "rgba(170,220,255,.85)", r: 26, dur: 2.5, hit: 0, dot: 2 },
        mash: { col: "#f0dca0", r: 28, dur: 5, hit: 0 },
      },
      J = {
        runner(n, c, u, k) {
          if (((n.cd -= c), n.state === "chase")) {
            if ((Te(n, k.x, k.y, n.d.speed, c), u < 34 && n.cd <= 0)) {
              ((n.state = "windup"), (n.t = n.d.windup * (n.d.prof && n.d.prof.quick ? 0.65 : 1)));
              const C = u || 1;
              ((n.lx = (k.x - n.x) / C), (n.ly = (k.y - n.y) / C));
            }
          } else if (n.state === "windup") ((n.t -= c), n.t <= 0 && ((n.state = "strike"), (n.t = 0.13)));
          else if (n.state === "strike") {
            n.t -= c;
            const C = (n.d.prof && n.d.prof.lunge) || 210;
            (Nav.move(n, n.lx * C * c, n.ly * C * c, !0),
              n.t <= 0 &&
                (F(n, n.x + n.lx * 6, n.y + n.ly * 6, 13) && b(n.d.dmg, { kx: n.lx, ky: n.ly, kf: 90 }), (n.state = "recover"), (n.t = 0.35), (n.cd = n.d.cd)));
          } else n.state === "recover" ? ((n.t -= c), n.t <= 0 && (n.state = "chase")) : (n.state = "chase");
        },
        swarm(n, c, u, k) {
          ((n.cd -= c), (n.wob += c * 6));
          const C = -(k.y - n.y),
            I = k.x - n.x,
            G = Math.hypot(C, I) || 1,
            K = Math.sin(n.wob) * ((n.d.prof && n.d.prof.wobble) || 26);
          (Te(n, k.x + (C / G) * K, k.y + (I / G) * K, n.d.speed, c),
            u < n.half + k.half + 5 && n.cd <= 0 && (b(n.d.dmg, { kx: (k.x - n.x) / (u || 1), ky: (k.y - n.y) / (u || 1), kf: 40 }), (n.cd = n.d.cd)));
        },
        imp(n, c, u, k) {
          if (((n.cd -= c), n.state === "windup")) {
            if (((n.t -= c), n.t <= 0)) {
              let W = k.x + k.vx * 0.55,
                X = k.y + k.vy * 0.55;
              const se = dist(W, X, k.x, k.y);
              (se > 60 && ((W = k.x + ((W - k.x) / se) * 60), (X = k.y + ((X - k.y) / se) * 60)),
                GS.lobs.push({ x0: n.x, y0: n.y - 14, x: n.x, y: n.y - 14, tx: W, ty: X, t: 0, dur: 0.75, kind: (n.d.prof && n.d.prof.lob) || "latte" }),
                Audio.play("splash"),
                (n.state = "chase"),
                (n.cd = n.d.cd));
            }
            return;
          }
          const C = Nav.flowDir(GS.world.dropField, k.x, k.y) || { x: 0, y: -1 },
            I = k.x + C.x * 80,
            G = k.y + C.y * 80;
          (u < 85 ? U(n, k.x, k.y, n.d.speed, c) : dist(n.x, n.y, I, G) > 30 && Te(n, I, G, n.d.speed, c),
            (n.face = k.x < n.x ? -1 : 1),
            n.cd <= 0 && u < 175 && Nav.los(n.x, n.y - 8, k.x, k.y - 8) && ((n.state = "windup"), (n.t = n.d.windup)));
        },
        ranged(n, c, u, k) {
          const C = n.d.prof || {},
            [I, G] = C.keep || [110, 170];
          ((n.cd -= c), (n.face = k.x < n.x ? -1 : 1));
          const K = Nav.los(n.x, n.y - 12, k.x, k.y - 8);
          if (n.state === "windup") {
            if (((n.t -= c), n.t <= 0)) {
              const W = Math.atan2(k.y - 8 - (n.y - 14), k.x - n.x),
                X = C.n || 1;
              for (let se = 0; se < X; se++) {
                const re = W + (X > 1 ? (se - (X - 1) / 2) * (C.spread || 0.2) : 0);
                GS.eproj.push({
                  x: n.x,
                  y: n.y - 14,
                  vx: Math.cos(re) * (C.sp || 160),
                  vy: Math.sin(re) * (C.sp || 160),
                  life: 2.4,
                  dmg: n.d.dmg,
                  r: C.r || 3.5,
                  col: C.col,
                  slow: C.slow || 0,
                });
              }
              (Audio.play("splash", 0.1), (n.state = "chase"), (n.cd = n.d.cd));
            }
            return;
          }
          (u < I ? U(n, k.x, k.y, n.d.speed, c) : (u > G || !K) && Te(n, k.x, k.y, n.d.speed, c),
            n.cd <= 0 && K && u < n.d.range && ((n.state = "windup"), (n.t = n.d.windup)));
        },
        roller(n, c, u, k) {
          const C = n.d.prof || {};
          if (((n.cd -= c), n.state === "chase" || n.state === "idle")) {
            if ((Te(n, k.x, k.y, n.d.speed * 0.45, c), n.cd <= 0 && u < 170 && Nav.los(n.x, n.y, k.x, k.y))) {
              ((n.state = "windup"), (n.t = n.d.windup));
              const I = u || 1;
              ((n.lx = (k.x - n.x) / I), (n.ly = (k.y - n.y) / I), (n.bnc = C.bounces || 2));
            }
          } else if (n.state === "windup") ((n.t -= c), n.t <= 0 && ((n.state = "roll"), (n.t = 1.6), (n.hitP = !1), Audio.play("leap")));
          else if (n.state === "roll") {
            n.t -= c;
            const I = C.roll || 150,
              G = Nav.move(n, n.lx * I * c, n.ly * I * c, !0);
            ((G.hx || G.hy) && n.bnc-- > 0
              ? (G.hx && (n.lx = -n.lx), G.hy && (n.ly = -n.ly), Fx.burst(n.x, n.y, "#6fae4c", 5, 60, 1.6))
              : (G.hx || G.hy) && (n.t = 0),
              !n.hitP && dist(n.x, n.y, k.x, k.y) < n.half + k.half + 3 && ((n.hitP = !0), b(n.d.dmg, { kx: n.lx, ky: n.ly, kf: 140 })),
              n.t <= 0 && ((n.state = "recover"), (n.t = 0.7), (n.vuln = 0.7), (n.cd = n.d.cd)));
          } else n.state === "recover" ? ((n.t -= c), n.t <= 0 && (n.state = "chase")) : (n.state = "chase");
        },
        trapper(n, c, u, k) {
          const C = n.d.prof || {};
          if (((n.cd -= c), (n.face = k.x < n.x ? -1 : 1), n.state === "windup")) {
            if (((n.t -= c), n.t <= 0)) {
              const I = Nav.flowDir(GS.world.dropField, k.x, k.y) || { x: 0, y: -1 },
                G = k.x + I.x * 40,
                K = k.y + I.y * 40;
              (GS.lobs.push({ x0: n.x, y0: n.y - 14, x: n.x, y: n.y - 14, tx: G, ty: K, t: 0, dur: 0.8, kind: C.trap || "grease" }),
                Audio.play("splash"),
                (n.state = "chase"),
                (n.cd = n.d.cd));
            }
            return;
          }
          if (
            (u < 90 ? U(n, k.x, k.y, n.d.speed, c) : u > 140 && Te(n, k.x, k.y, n.d.speed, c),
            C.trail && (n.trT = (n.trT || 0) - c) <= 0 && ((n.trT = 1.2), !Nav.blocked(n.x, n.y, 2, !1)))
          ) {
            const I = typeof C.trail == "string" ? C.trail : "soy";
            GS.puddles.push({ x: n.x, y: n.y, r: 14, t: 2.5, max: 2.5, kind: I, col: x[I].col, dot: 0, tick: 0 });
          }
          n.cd <= 0 && u < n.d.range && Nav.los(n.x, n.y - 8, k.x, k.y - 8) && ((n.state = "windup"), (n.t = n.d.windup));
        },
        assassin(n, c, u, k) {
          const C = n.d.prof || {};
          if (((n.cd -= c), (n.face = k.x < n.x ? -1 : 1), n.state === "mark")) {
            if (((n.t -= c), n.t <= 0)) {
              const I = Math.atan2(n.ly - n.y, n.lx - n.x),
                G = n.lx - Math.cos(I) * 18,
                K = n.ly - Math.sin(I) * 18;
              (Fx.ring(n.x, n.y - 10, "#9b6bff", 20, 0.3),
                Nav.blocked(G, K, n.half, !0) || ((n.x = G), (n.y = K)),
                Fx.ring(n.x, n.y - 10, "#9b6bff", 26, 0.3),
                (n.state = "strike"),
                (n.t = 0.12));
            }
          } else
            n.state === "strike"
              ? ((n.t -= c),
                n.t <= 0 &&
                  (dist(n.lx, n.ly, k.x, k.y) < 26 &&
                    b(n.d.dmg, { kx: (k.x - n.x) / (u || 1), ky: (k.y - n.y) / (u || 1), kf: 110 }) &&
                    (C.slow && (k.slowT = Math.max(k.slowT || 0, C.slow)), C.poison && (k.poisonT = C.poison)),
                  Fx.ring(n.lx, n.ly, "#ff5a8a", 26, 0.3),
                  Audio.play("slam"),
                  (n.state = "recover"),
                  (n.t = 0.9),
                  (n.vuln = 0.9),
                  (n.cd = n.d.cd)))
              : n.state === "recover"
                ? ((n.t -= c), n.t <= 0 && (n.state = "chase"))
                : (u > 120 ? Te(n, k.x, k.y, n.d.speed, c) : u < 70 && U(n, k.x, k.y, n.d.speed, c),
                  n.cd <= 0 &&
                    u < 200 &&
                    Nav.los(n.x, n.y - 8, k.x, k.y - 8) &&
                    ((n.state = "mark"), (n.t = n.d.windup), (n.lx = k.x), (n.ly = k.y), Audio.play("warn", 0.2)));
        },
        bruiser(n, c, u, k) {
          if (((n.cd -= c), n.state === "chase")) {
            if ((Te(n, k.x, k.y, n.d.speed, c), u < 42 && n.cd <= 0)) {
              ((n.state = "windup"), (n.t = n.d.windup));
              const C = u || 1;
              ((n.lx = n.x + ((k.x - n.x) / C) * 16), (n.ly = n.y + ((k.y - n.y) / C) * 16), (n.face = k.x < n.x ? -1 : 1));
            }
          } else if (n.state === "windup") {
            if (((n.t -= c), n.t <= 0)) {
              const C = (n.d.prof && n.d.prof.r) || 24;
              (F(n, n.lx, n.ly, C) && b(n.d.dmg, { kx: (k.x - n.x) / (u || 1), ky: (k.y - n.y) / (u || 1), kf: 150 }),
                Fx.ring(n.lx, n.ly, "#ffb347", C + 2, 0.3),
                Fx.burst(n.lx, n.ly, "#c9b48e", 8, 80, 2),
                Audio.play("slam"),
                Fx.shake(2),
                (n.state = "recover"),
                (n.t = 0.9),
                (n.vuln = 0.9),
                (n.cd = n.d.cd));
            }
          } else n.state === "recover" ? ((n.t -= c), n.t <= 0 && (n.state = "chase")) : (n.state = "chase");
        },
        caster(n, c, u, k) {
          ((n.cd -= c), (n.face = k.x < n.x ? -1 : 1));
          const C = Nav.los(n.x, n.y - 12, k.x, k.y - 8);
          if (n.state === "windup" || n.state === "charge3") {
            if (((n.t -= c), n.t <= 0)) {
              const I = Math.atan2(k.y - 8 - (n.y - 18), k.x - n.x),
                G = n.state === "charge3" ? 3 : 1;
              for (let K = 0; K < G; K++) {
                const W = I + (G > 1 ? (K - 1) * 0.26 : 0),
                  X = G > 1 ? 140 : 160;
                GS.eproj.push({
                  x: n.x,
                  y: n.y - 18,
                  vx: Math.cos(W) * X,
                  vy: Math.sin(W) * X,
                  life: 2.2,
                  dmg: n.d.dmg,
                  r: G > 1 ? 4.5 : 3.5,
                  big: G > 1,
                  col: n.d.prof && n.d.prof.col,
                  slow: G > 1 && n.d.prof && n.d.prof.slowOrb ? 1.2 : 0,
                });
              }
              ((n.state = "chase"), (n.cd = n.d.cd));
            }
            return;
          }
          (u < 105 ? U(n, k.x, k.y, n.d.speed, c) : (u > 165 || !C) && Te(n, k.x, k.y, n.d.speed, c),
            n.cd <= 0 &&
              C &&
              u < 195 &&
              (n.shots++,
              n.shots % ((n.d.prof && n.d.prof.triple) || 3) === 0
                ? ((n.state = "charge3"), (n.t = 0.65), Audio.play("charge"))
                : ((n.state = "windup"), (n.t = n.d.windup))));
        },
        mimic(n, c, u, k) {
          if (((n.cd -= c), n.state === "alert"))
            ((n.t -= c), (n.lx = k.x), (n.ly = k.y), n.t <= 0 && ((n.state = "leap"), (n.t = 0), (n.x0 = n.x), (n.y0 = n.y), (n.dur = 0.45)));
          else if (n.state === "leap") {
            n.t += c;
            const C = Math.min(1, n.t / n.dur);
            ((n.x = lerp(n.x0, n.lx, C)),
              (n.y = lerp(n.y0, n.ly, C)),
              (n.jz = Math.sin(C * Math.PI) * 26),
              C >= 1 &&
                ((n.jz = 0),
                Nav.blocked(n.x, n.y, n.half, !0) && Nav.unstick(n, !0),
                dist(n.x, n.y, k.x, k.y) < 20 && b(n.d.dmg, { pkg: 5, kx: (k.x - n.x) / (u || 1), ky: (k.y - n.y) / (u || 1), kf: 120 }),
                Fx.ring(n.x, n.y, "#f1ebdf", 22, 0.3),
                Fx.burst(n.x, n.y, "#f1ebdf", 8, 70, 2),
                Audio.play("bump"),
                (n.state = "recover"),
                (n.t = 0.5),
                (n.cd = 0.8)));
          } else
            n.state === "chase"
              ? (Te(n, k.x, k.y, n.d.speed, c), u < 28 && n.cd <= 0 && ((n.state = "windup"), (n.t = 0.32)))
              : n.state === "windup"
                ? ((n.t -= c),
                  n.t <= 0 &&
                    (F(n, n.x, n.y, 16) && b(6, { kx: (k.x - n.x) / (u || 1), ky: (k.y - n.y) / (u || 1), kf: 70 }),
                    (n.state = "recover"),
                    (n.t = 0.4),
                    (n.cd = n.d.cd)))
                : n.state === "recover"
                  ? ((n.t -= c), n.t <= 0 && (n.state = "chase"))
                  : (n.state = "chase");
        },
        tank(n, c, u, k) {
          if (((n.cd -= c), Te(n, k.x, k.y, n.d.speed, c), u < n.half + k.half + 6 && n.cd <= 0)) {
            const C = u || 1;
            (b(n.d.dmg, { kx: (k.x - n.x) / C, ky: (k.y - n.y) / C, kf: 170 }), (n.cd = n.d.cd), Audio.play("bump"));
          }
        },
        knight(n, c, u, k) {
          ((n.cd -= c), (n.ccd -= c));
          const C = n.state;
          if (C === "chase") {
            if ((Te(n, k.x, k.y, n.d.speed, c), u < 44 && n.cd <= 0)) {
              ((n.state = "windup"), (n.t = n.d.windup));
              const I = u || 1;
              ((n.lx = n.x + ((k.x - n.x) / I) * 18), (n.ly = n.y + ((k.y - n.y) / I) * 18));
            } else if (n.ccd <= 0 && u > 70 && u < 220 && Nav.los(n.x, n.y - 10, k.x, k.y - 6)) {
              ((n.state = "aim"), (n.t = 0.85));
              const I = u || 1;
              ((n.lx = (k.x - n.x) / I), (n.ly = (k.y - n.y) / I), (n.face = n.lx < 0 ? -1 : 1));
              let G = 0;
              for (; G < 300 && !Nav.blocked(n.x + n.lx * G, n.y + n.ly * G, 6, !1); ) G += 6;
              ((n.lane = G), Audio.play("charge"));
            }
          } else if (C === "windup")
            ((n.t -= c),
              n.t <= 0 &&
                (F(n, n.lx, n.ly, 28) && b(n.d.dmg, { kx: (k.x - n.x) / (u || 1), ky: (k.y - n.y) / (u || 1), kf: 160 }),
                Fx.ring(n.lx, n.ly, "#c6ccd3", 30, 0.3),
                Audio.play("slam"),
                (n.state = "recover"),
                (n.t = 0.6),
                (n.cd = n.d.cd)));
          else if (C === "aim") ((n.t -= c), n.t <= 0 && ((n.state = "charge"), (n.t = 0), (n.cdist = 0)));
          else if (C === "charge") {
            const I = 300 * c,
              G = Nav.move(n, n.lx * I, n.ly * I, !0);
            ((n.cdist += I),
              Math.random() < 0.6 &&
                Fx.part({ x: n.x, y: n.y, vx: -n.lx * 40, vy: -n.ly * 40, life: 0.35, max: 0.35, size: 3, color: "rgba(200,200,200,.6)", kind: "steam" }),
              dist(n.x, n.y, k.x, k.y) < n.half + k.half + 4
                ? (b(20, { pkg: 12, kx: n.lx, ky: n.ly, kf: 230 }), Fx.shake(6), Audio.play("slam"), (n.state = "recover"), (n.t = 0.7), (n.ccd = 4.5))
                : G.hx || G.hy
                  ? ((n.state = "stunned"),
                    (n.t = 1.6),
                    (n.vuln = 1.6),
                    (n.ccd = 4.5),
                    Fx.shake(5),
                    Audio.play("slam"),
                    Fx.burst(n.x + n.lx * 14, n.y + n.ly * 14 - 10, "#c6ccd3", 12, 110, 2.2))
                  : n.cdist > 290 && ((n.state = "recover"), (n.t = 0.5), (n.ccd = 4.5)));
          } else C === "stunned" || C === "recover" ? ((n.t -= c), n.t <= 0 && (n.state = "chase")) : (n.state = "chase");
        },
        jugger(n, c, u, k) {
          if (((n.cd -= c), (n.mcd -= c), n.state === "chase"))
            (u > 90 && Te(n, k.x, k.y, n.d.speed, c),
              (n.face = k.x < n.x ? -1 : 1),
              u < 42 && n.mcd <= 0
                ? ((n.state = "slam"), (n.t = 0.8), (n.lx = n.x), (n.ly = n.y))
                : n.cd <= 0 && u < 230 && ((n.state = "windup"), (n.t = n.d.windup), Audio.play("charge")));
          else if (n.state === "windup") {
            if (((n.t -= c), n.t <= 0)) {
              const C = Nav.flowDir(GS.world.dropField, k.x, k.y) || { x: 0, y: -1 },
                I = [
                  [k.x, k.y],
                  [k.x + k.vx * 0.7 + C.x * 30, k.y + k.vy * 0.7 + C.y * 30],
                  [k.x + GS.run.rng.range(-60, 60), k.y + GS.run.rng.range(-50, 20)],
                ];
              n.d.prof && n.d.prof.zones > 3 && I.push([k.x + GS.run.rng.range(-70, 70), k.y + GS.run.rng.range(-70, 0)]);
              for (const [G, K] of I)
                Nav.blocked(G, K, 4, !1) ||
                  GS.zones.push({ x: G, y: K, r: 26, t: 0, warn: 1, act: 0.7, hit: !1, src: n, kind: (n.d.prof && n.d.prof.zone) || "steam" });
              ((n.state = "chase"), (n.cd = n.d.cd));
            }
          } else
            n.state === "slam"
              ? ((n.t -= c),
                n.t <= 0 &&
                  (F(n, n.lx, n.ly, 40) && b(14, { kx: (k.x - n.x) / (u || 1), ky: (k.y - n.y) / (u || 1), kf: 190 }),
                  Fx.ring(n.x, n.y, "#ffb347", 40, 0.35),
                  Fx.steam(n.x, n.y - 20, 8, 30),
                  Audio.play("slam"),
                  Fx.shake(4),
                  (n.state = "chase"),
                  (n.mcd = 2.2)))
              : (n.state = "chase");
        },
      };
    function $(n, c) {
      const u = n.t;
      return u < c.idle ? "idle" : u < c.idle + c.warn ? "warn" : u < c.idle + c.warn + c.active ? "active" : "cool";
    }
    function E(n) {
      const c = GS.run,
        u = GS.player,
        k = c.steam,
        C = (G) => G > GS.cam.y - 40 && G < GS.cam.y + View.h + 40,
        I = (G, K, W, X) => {
          ((G.t += n), G.t >= G.per && ((G.t -= G.per), G.cyc++, (G.hit = !1)));
          const se = $(G, k);
          if (
            (se !== G.ph &&
              (se === "active" && C(X) && Audio.play("steam", 0.2), se === "warn" && C(X) && (Audio.play("warn", 0.2), c.n >= 3 && s("tut_steam")), (G.ph = se)),
            se === "active")
          ) {
            !G.hit && K(u.x, u.y, u.half) && b(9, { pkg: 7, steam: !0 }) && (G.hit = !0);
            for (const re of GS.enemies)
              !re.dead &&
                re.steamCyc !== G.cyc + G.x0 + G.y &&
                re.state !== "dormant" &&
                K(re.x, re.y, re.half) &&
                ((re.steamCyc = G.cyc + G.x0 + G.y), O(re, 10, { noAggro: !0 }));
            C(X) && Math.random() < n * 30 && Fx.steam(W(), X, 1, 8);
          }
        };
      for (const G of GS.jets)
        I(
          G,
          (K, W, X) => K + X > G.x0 && K - X < G.x1 && W > G.y - 12 && W < G.y + 16,
          () => lerp(G.x0, G.x1, Math.random()),
          G.y,
        );
      for (const G of GS.grates)
        ((G.x0 = G.x),
          I(
            G,
            (K, W, X) => dist(K, W, G.x, G.y) < G.r + 2 + X * 0.2,
            () => G.x + (Math.random() - 0.5) * 30,
            G.y,
          ));
      for (let G = GS.zones.length - 1; G >= 0; G--) {
        const K = GS.zones[G];
        if (
          ((K.t += n),
          K.t > K.warn &&
            K.t < K.warn + K.act &&
            (!K.hit && dist(u.x, u.y, K.x, K.y) < K.r + 2 && b(10, { pkg: 8, steam: !0 }) && (K.hit = !0),
            Math.random() < n * 40 && Fx.steam(K.x, K.y, 1, K.r * 1.4),
            K.snd || ((K.snd = !0), Audio.play("steam", 0.15))),
          K.t > K.warn + K.act)
        ) {
          const W = x[K.kind];
          (W &&
            !Nav.blocked(K.x, K.y, 2, !1) &&
            GS.puddles.push({ x: K.x, y: K.y, r: W.r, t: W.dur, max: W.dur, kind: K.kind, col: W.col, dot: W.dot || 0, tick: 0 }),
            GS.zones.splice(G, 1));
        }
      }
      for (let G = GS.lobs.length - 1; G >= 0; G--) {
        const K = GS.lobs[G];
        K.t += n;
        const W = Math.min(1, K.t / K.dur);
        if (((K.x = lerp(K.x0, K.tx, W)), (K.y = lerp(K.y0, K.ty, W) - Math.sin(W * Math.PI) * 30), W >= 1)) {
          const X = x[K.kind] || x.latte;
          (Nav.blocked(K.tx, K.ty, 2, !1) ||
            GS.puddles.push({ x: K.tx, y: K.ty, r: X.r, t: X.dur, max: X.dur, kind: K.kind, col: X.col, dot: X.dot || 0, tick: 0 }),
            dist(K.tx, K.ty, u.x, u.y) < 16 && b(X.hit, {}),
            Fx.burst(K.tx, K.ty, X.col, 8, 60, 2),
            GS.lobs.splice(G, 1));
        }
      }
      for (let G = GS.puddles.length - 1; G >= 0; G--) {
        const K = GS.puddles[G];
        ((K.t -= n),
          K.dot && (K.tick -= n) <= 0 && dist2(u.x, u.y, K.x, K.y) < K.r * K.r && ((K.tick = 0.6), b(K.dot, { haz: !0 })),
          K.t <= 0 && GS.puddles.splice(G, 1));
      }
      for (const G of GS.carts) {
        const K = G.x;
        ((G.x += G.vx * n), G.x < G.minX && ((G.x = G.minX), (G.vx = Math.abs(G.vx))), G.x > G.maxX && ((G.x = G.maxX), (G.vx = -Math.abs(G.vx))));
        const W = G.x - K,
          X = G.hw + u.half - Math.abs(u.x - G.x),
          se = G.hh + u.half - Math.abs(u.y - G.y);
        if (X > 0 && se > 0)
          if (se < X) Nav.move(u, 0, u.y < G.y ? -se : se, !1);
          else {
            const re = u.x < G.x ? -X : X,
              Oe = u.x;
            (Nav.move(u, re, 0, !1),
              Math.abs(u.x - Oe) < Math.abs(re) - 0.5 && ((G.x = K - W), (G.vx = -G.vx), Nav.move(u, 0, u.y < G.y ? -2 : 2, !1)),
              u.cartCd <= 0 &&
                Math.sign(W) === Math.sign(u.x - G.x) &&
                c.picked &&
                ((u.cartCd = 1.1), b(6, { pkg: 5 * c.pkg.impactMul, impact: !0, kx: Math.sign(W), ky: 0, kf: 150 }), Audio.play("bump"), Fx.shake(3)));
          }
        for (const re of GS.enemies)
          !re.dead && Math.abs(re.x - G.x) < G.hw + re.half && Math.abs(re.y - G.y) < G.hh + re.half && Nav.move(re, 0, re.y < G.y ? -2 : 2, !0);
      }
    }
    function _() {
      const n = GS.run,
        c = GS.player,
        u = GS.world;
      if (!n.picked && dist(c.x, c.y, u.pickup.x, u.pickup.y) < 26) {
        ((n.picked = !0),
          Audio.play("pickup"),
          Fx.burst(u.pickup.x, u.pickup.y - 12, "#ffd166", 16, 100, 2.4),
          Fx.ring(c.x, c.y - 10, "#ffd166", 40),
          Fx.text(c.x, c.y - 34, txt("orderTaken"), "#ffd166", 11, 1.2),
          s("tut_go"),
          n.n === 5 && s("tut_heavy"),
          (n.ch.tut || []).forEach(s));
        const I = { hot: "tut_hot", frozen: "tut_frozen", fizzy: "tut_fizzy", vip: "tut_vip" }[n.pkg.rule];
        (I && s(I), n.pkg.shownAs === "MYSTERY_ORDER" && s("tut_mystery"), GS.world.drops.length > 1 && s("tut_multidrop"));
      }
      for (const I of u.heals)
        (I.y > GS.cam.y && I.y < GS.cam.y + View.h && n.picked && s("tut_heal"),
          !I.used &&
            n.picked &&
            dist(c.x, c.y, I.x, I.y) < 20 &&
            ((I.used = !0),
            (n.stats.healUsed = !0),
            T(35),
            Audio.play("heal"),
            Fx.burst(I.x, I.y - 10, "#5fd3b4", 14, 80, 2.4),
            Fx.ring(c.x, c.y - 8, "#5fd3b4", 34)));
      const k = u.checkpoint;
      if ((k && !k.used && n.picked && k.y > GS.cam.y && k.y < GS.cam.y + View.h && s("tut_check"), k && !k.used && n.picked && c.y < k.y + 2)) {
        ((k.used = !0), T(15), Audio.play("checkpoint"), Fx.ring(c.x, c.y - 8, "#5fd3b4", 50, 0.6));
        const I = n.mods;
        (I.cpHeal && T(c.maxHp * I.cpHeal),
          I.cpPkg && ((c.pkgHp = Math.min(c.pkgMax, c.pkgHp + c.pkgMax * I.cpPkg)), Fx.text(c.x + 10, c.y - 40, txt("pkgRepaired"), "#ffd38a", 9)),
          I.cpBoost && (n.cpBoostT = 5),
          Fx.text(c.x, c.y - 30, txt("checkpoint"), "#5fd3b4", 11, 1.2),
          t(n.xpPlan.cp, "cp"));
      }
      if (
        (u.flag[Math.floor(c.y / TILE) * COLS + Math.floor(c.x / TILE)] & 1 &&
          ((n.stats.risky = !0), n.picked && !n.riskyXp && ((n.riskyXp = !0), t(n.xpPlan.risky, "risky"))),
        n.picked)
      ) {
        const I = u.rowSeg[clamp(Math.floor(c.y / TILE), 0, u.rows - 1)];
        n.xpPlan.routeSegIdx.has(I) && !n.segSeen[I] && ((n.segSeen[I] = 1), t(n.xpPlan.seg, "route"));
        const G = u.segs[u.rowSeg[clamp(Math.floor(c.y / TILE), 0, u.rows - 1)]];
        G && G.name.startsWith("SPLIT") && c.y < (G.r1 + 3) * TILE && s("tut_split");
        const K = Nav.fieldAt(u.dropField, c.x, c.y);
        K >= 0 && K < n.stats.minDist && (n.stats.minDist = K);
      }
    }
    function P(n, c) {
      const u = GS.world,
        k = GS.player;
      if (c.done) return;
      ((c.done = !0), n.stats.drops++, n.dropIdx++);
      const C = u.drops[n.dropIdx];
      ((u.drop = C),
        (u.dropField = C.field),
        t(n.xpPlan.drop, "drop"),
        Audio.play("pickup"),
        Fx.ring(k.x, k.y - 10, "#5fd3b4", 46),
        Fx.burst(c.cx, c.cy, "#5fd3b4", 14, 90, 2.2),
        Fx.text(k.x, k.y - 36, txt("dropDone", n.stats.drops, n.stats.dropsTotal), "#5fd3b4", 11, 1.4),
        Bus.emit("DROP_COMPLETED", { idx: c.idx, of: n.stats.dropsTotal }));
    }
    function B(n, c) {
      const u = GS.run;
      if (!u || u.ended) return;
      if (!n && u.state === "play" && Zi.offer && Zi.offer(u, c)) {
        ((u.reviveOffered = !0), (u.state = "revive"), (u.reviveReason = c), Input.reset(), Bus.emit("revive", { reason: c }));
        return;
      }
      ((u.ended = !0), (u.success = n), (u.reason = c), (u.state = "ending"), (u.endT = n ? 1.7 : 1.5));
      const k = GS.player;
      if (
        ((u.stats.time = u.time),
        (u.stats.pkgPct = k.pkgHp / k.pkgMax),
        u.pkgState && ((u.stats.temp = u.pkgState.temp), (u.stats.cold = u.pkgState.cold)),
        (u.stats.hp = k.hp),
        (u.stats.maxHp = k.maxHp),
        (u.stats.pkgHp = k.pkgHp),
        (u.stats.pkgMax = k.pkgMax),
        (u.stats.progress = clamp(1 - u.stats.minDist / Math.max(1, GS.world.pathLen), 0, 1)),
        n && (u.stats.progress = 1),
        Input.reset(),
        o(),
        (u.settled = u.mode === "campaign" ? Progression.settle(u) : br.settle(u)),
        n)
      ) {
        Audio.play("win");
        for (let C = 0; C < 40; C++)
          Fx.part({
            x: k.x,
            y: k.y - 10,
            vx: (Math.random() - 0.5) * 260,
            vy: -Math.random() * 260,
            grav: 400,
            life: 1.4,
            max: 1.4,
            size: 3,
            color: ["#ffd166", "#e5533d", "#5fd3b4", "#5aa9e6", "#fff1dc"][C % 5],
            kind: "sq",
            drag: 0.6,
          });
      } else (Audio.play("fail"), Fx.burst(k.x, k.y - 10, "#3a2418", 16, 80, 3), Fx.shake(5));
    }
    function Y(n) {
      const c = GS.run;
      if (!c) return;
      if (((GS.t += n), i(n), c.paused || c.state === "intro" || c.state === "pick")) {
        r(n, !0);
        return;
      }
      if (c.state === "ending") {
        ((c.endT -= n), te(n), r(n), c.endT <= 0 && c.state === "ending" && ((c.state = "done"), Bus.emit("end", c)));
        return;
      }
      if (c.state !== "play") return;
      if (
        (c.picked && !BossMgr.inArena(c) && (c.time += n),
        (c.procT -= n),
        c.procT <= 0 && ((c.procT = S.procWindow), (c.procN = 0)),
        (c.thunderCd -= n),
        (c.guardCd -= n),
        (GS.navT -= n),
        GS.navT <= 0 && c.picked)
      ) {
        GS.navT = 0.25;
        const I = GS.player;
        Nav.bfs([[Math.floor(I.x / TILE), Math.floor(I.y / TILE)]], !0, 34, GS.enemyField);
      }
      if ((Q(n), le(n), Pe(n), c.picked)) (L(n), E(n));
      else for (const I of GS.enemies) I.anim += n * 3;
      if ((_(), te(n), r(n), c.state !== "play")) return;
      const u = GS.player,
        k = OrderMeter.update(c, u, n, { nearSteam: c.picked && OrderMeter.nearSteam(GS, u) }),
        C = BossMgr.update(c, n);
      if (u.hp <= 0) B(!1, "hp");
      else if (u.pkgHp <= 0) B(!1, "pkg");
      else if (k) B(!1, k);
      else if (C) B(!1, C);
      else if (c.picked && c.time >= c.timer) ((c.time = c.timer), B(!1, "time"));
      else if (c.picked) {
        const I = GS.world.drop;
        if (u.x > I.x0 && u.x < I.x1 && u.y > I.y0 && u.y < I.y1) {
          const G = OrderMeter.deliveryCheck(c, u);
          G ? B(!1, G) : I.final ? (!c.boss || c.boss.state === "dead") && ((c.stats.drops = c.stats.dropsTotal), B(!0, null)) : P(c, I);
        }
      }
      c.state === "play" && c.pendingPicks > 0 && N();
    }
    function te(n) {
      for (let c = GS.parts.length - 1; c >= 0; c--) {
        const u = GS.parts[c];
        if (((u.life -= n), u.life <= 0)) {
          GS.parts.splice(c, 1);
          continue;
        }
        const k = Math.exp(-u.drag * n);
        ((u.vx *= k), (u.vy *= k), (u.vy += u.grav * n), (u.x += u.vx * n), (u.y += u.vy * n));
      }
      for (let c = GS.floats.length - 1; c >= 0; c--) {
        const u = GS.floats[c];
        ((u.life -= n), (u.y -= 26 * n), u.life <= 0 && GS.floats.splice(c, 1));
      }
      for (let c = GS.bolts.length - 1; c >= 0; c--) ((GS.bolts[c].life -= n), GS.bolts[c].life <= 0 && GS.bolts.splice(c, 1));
    }
    function r(n, c) {
      const u = GS.cam,
        k = GS.player,
        C = GS.world;
      if (!k) return;
      const I = clamp(k.y - View.h * 0.6, 0, Math.max(0, C.h - View.h));
      (c || (u.y += (I - u.y) * Math.min(1, 7 * n)),
        (u.y = clamp(u.y, 0, Math.max(0, C.h - View.h))),
        (u.shake = Math.max(0, u.shake - n * 18)),
        (u.ox = (Math.random() - 0.5) * u.shake),
        (u.oy = (Math.random() - 0.5) * u.shake));
    }
    function D(n) {
      n.offer = SkillMgr.offer(n);
    }
    function w() {
      const n = GS.run,
        c = n.startPicks;
      if (!c) {
        ((n.state = "play"), Bus.emit("resume"));
        return;
      }
      ((n.state = "pick"), (n.pickKind = "start"), (n.pickIdx = 0), (n.pickTotal = c), (n.picksLeft = c), D(n), Bus.emit("pick", { kind: "start" }));
    }
    function N() {
      const n = GS.run;
      ((n.state = "pick"),
        (n.pickKind = "level"),
        (n.pickIdx = 0),
        (n.pickTotal = n.pendingPicks),
        (n.picksLeft = n.pendingPicks),
        (n.pendingPicks = 0),
        Input.reset(),
        D(n),
        Bus.emit("pick", { kind: "level" }));
    }
    function A(n) {
      const c = GS.run;
      return !c || c.state !== "pick" || !c.offer.includes(n)
        ? !1
        : (SkillMgr.apply(c, n),
          c.picksLeft--,
          c.pickIdx++,
          (c.pickN = (c.pickN || 0) + 1),
          Bus.emit("SKILL_PICKED", { id: n, kind: SkillMgr.kindOf(n) }),
          c.picksLeft > 0
            ? (D(c), Bus.emit("pick", { kind: c.pickKind }))
            : c.pendingPicks > 0
              ? N()
              : ((c.state = "play"), (c.offer = []), Bus.emit("resume"), c.n === 1 && !c.picked && (s("tut_move"), s("tut_pickup"))),
          !0);
    }
    function q() {
      const n = GS.run,
        c = GS.player;
      return !n || n.state !== "revive"
        ? !1
        : ((c.hp = Math.max(1, Math.round(c.maxHp * rt.hp))),
          (c.pkgHp = Math.min(c.pkgMax, Math.max(0, c.pkgHp) + c.pkgMax * rt.pkg)),
          n.boss && BossMgr.inArena(n) ? (n.boss.time += rt.time) : (n.timer += rt.time),
          (c.inv = rt.inv),
          (c.pkgInv = rt.inv),
          (GS.eproj.length = 0),
          (n.revived = !0),
          (n.state = "play"),
          Fx.ring(c.x, c.y - 8, "#5fd3b4", 60, 1),
          Bus.emit("resume"),
          !0);
    }
    function he() {
      const n = GS.run;
      return !n || n.state !== "revive" ? !1 : ((n.state = "play"), B(!1, n.reviveReason), !0);
    }
    function z() {
      const n = GS.run;
      return !n || n.state !== "pick" || n.rerolls <= 0 ? !1 : (n.rerolls--, D(n), Bus.emit("pick", { kind: n.pickKind, reroll: !0 }), !0);
    }
    function ie(n) {
      const c = GS.run;
      return !c || c.ended || c.state !== "play" ? !1 : ((c.paused = n), Input.reset(), !0);
    }
    function de() {
      const n = GS.run;
      n && (n.ended || ((n.ended = !0), (n.success = !1), (n.reason = "quit"), (n.state = "done")), o(), (GS.run = null));
    }
    return (
      BossMgr.bind({ G: GS, hurtPlayer: b, spawnHelper: l, Fx: Fx, Audio: Audio, Bus: Bus, showHint: s, T: txt, Save: Save, activate: ee }),
      {
        start: m,
        update: Y,
        recalc: h,
        beginPicks: w,
        choose: A,
        reroll: z,
        revive: q,
        declineRevive: he,
        pause: ie,
        quit: de,
        endRun: B,
        hurtPlayer: b,
        remainingFrac: ce,
        showHint: s,
        pickTarget: ne,
        addXp: t,
        CAPS: S,
        completeDrop: P,
      }
    );
  })();
