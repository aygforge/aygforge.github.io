import { ENEMIES, ENEMY_BY_SHORT } from "../data/enemies.js";
import { EVOLUTIONS, EVO_LIST, Jr, SKILLS, SKILL_LIST } from "../data/skills.js";
import { Ci } from "./save.js";
import { GS } from "./state.js";
import { Audio } from "./audio.js";
import { Fx } from "./fx.js";
import { Ii, Xi, xs } from "./progression.js";
import { Game } from "./game.js";

export const SkillMgr = {
    count: Xi,
    compute(e, a = []) {
      const s = (m) => Xi(e, m),
        i = (m) => a.includes(m),
        o = s("electric_card") ? "electric" : s("frozen_payment") ? "frozen" : s("burning_receipt") ? "burn" : s("toxic_payment") ? "toxic" : null,
        d = {
          extra: s("double_order"),
          extraMul: 0.6,
          rapid: s("rapid_payment"),
          intervalMul: 1,
          pierce: s("piercing_card"),
          pierceFall: 0.65,
          bounce: s("ricochet") ? 2 : 0,
          bounceFall: 0.7,
          critC: 0.15 * s("critical_receipt") + 0.08 * s("precision_payment"),
          critM: 0.5 * s("critical_receipt"),
          diag: s("diagonal_delivery") > 0,
          elem: o,
          helmet: s("reinforced_helmet"),
          hpAdd: 0,
          shield: s("emergency_shield") > 0,
          shieldCd: 8,
          cashback: s("cashback") > 0,
          pkgMul: s("protective_packaging") ? 0.7 : 1,
          steamPkgMul: s("heat_resistant_bag") ? 0.4 : 1,
          express: s("express_courier"),
          brake: s("emergency_brake") > 0,
          lastMinute: s("last_minute") > 0,
          shortcut: s("shortcut_expert") > 0,
          balance: s("perfect_balance") > 0,
          kbMul: s("perfect_balance") ? 0.4 : 1,
          dmgMul: 1 + 0.15 * s("power_transaction"),
          rangeMul: 1 + 0.15 * s("extended_signal"),
          every5: s("overcharged_pos") ? 1.75 : 0,
          every3: s("triple_transaction") ? 1.5 : 0,
          knock: s("heavy_receipt") > 0,
          explode: s("explosive_card") > 0,
          execute: s("execution_receipt") ? 0.35 : 0,
          eliteMul: s("elite_collector") ? 1.25 : 1,
          bossMul: s("boss_invoice") ? 1.25 : 1,
          pointBlank: s("point_blank") > 0,
          longDist: s("long_distance_payment") > 0,
          chainMul: s("static_charge") ? 1.25 : 1,
          thunder: s("thunder_strike") ? { ch: 0.15, r: 40, cd: 1.5, mul: 0.6 } : null,
          slowDur: s("frostbite") ? 1.5 : 1,
          slowMul: 0.55,
          slowedBonus: s("ice_shatter") ? 0.2 : 0,
          flameBurst: s("flame_burst") > 0,
          dotMul: s("heatwave") ? 1.35 : 1,
          venom: s("venom_spread") ? 2 : 0,
          poisonDur: 4,
          corrode: s("corrosion") ? 0.15 : 0,
          drAdd: 0.1 * s("heavy_armor"),
          cpHeal: s("first_aid_kit") ? 0.15 : 0,
          impactPkgMul: s("shock_absorber") ? 0.7 : 1,
          thermalDecayMul: s("insulated_box") ? 0.75 : 1,
          heatExMul: s("cooling_system") ? 0.75 : 1,
          lastStand: s("last_stand") ? 0.2 : 0,
          cpPkg: s("package_repair") ? 0.15 : 0,
          turbo: s("turbo_delivery") > 0,
          slowResist: s("quick_recovery") ? 0.4 : 0,
          fizzyMul: s("smooth_rider") ? 0.7 : 1,
          slickMul: s("light_footprint") ? 0.75 : 1,
          timeBonus: s("time_extension") ? 8 : 0,
          cpBoost: s("checkpoint_boost") > 0,
          finalSprint: s("final_sprint") > 0,
          speedMul: 1,
          coinGold: s("golden_receipt") ? 0.15 : 0,
          lucky: s("lucky_customer") > 0,
          xpMul: s("fast_learner") ? 1.15 : 1,
          bonusContract: s("bonus_contract") ? 0.2 : 0,
          eliteBounty: s("elite_bounty") > 0,
          rerollGrant: s("second_choice"),
          barrage: !1,
          atomic: !1,
          bounceChain: !1,
          pierceFreeze: !1,
          critBurn: !1,
          wildfire: !1,
          acid: !1,
          guardian: !1,
        };
      return (
        i("payment_storm") && ((d.extraMul = 1), (d.intervalMul *= 0.85)),
        i("infinity_receipt") && ((d.pierce = 3), (d.bounce = 4), (d.pierceFall = 0.85), (d.bounceFall = 0.85)),
        i("perfect_transaction") && ((d.critC += 0.15), (d.critM += 0.75)),
        i("card_barrage") && (d.barrage = !0),
        i("atomic_payment") && (d.atomic = !0),
        i("titan_breaker") && ((d.eliteMul = 1.6), (d.bossMul = 1.6)),
        i("chain_reaction") && (d.bounceChain = !0),
        i("thunder_network") && (d.thunder = { ch: 0.3, r: 60, cd: 1, mul: 0.8 }),
        i("absolute_zero") && (d.pierceFreeze = !0),
        i("glacial_impact") && (d.slowedBonus = 0.45),
        i("inferno_receipt") && (d.critBurn = !0),
        i("wildfire") && (d.wildfire = !0),
        i("pandemic_payment") && ((d.venom = 4), (d.poisonDur = 6)),
        i("acid_transaction") && (d.acid = !0),
        i("iron_courier") && ((d.hpAdd = 40), (d.drAdd += 0.1)),
        i("guardian_protocol") && ((d.shieldCd = 5), (d.guardian = !0)),
        i("fortress_package") && ((d.pkgMul = 0.5), (d.steamPkgMul = 0.25)),
        i("thermal_master") && ((d.thermalDecayMul = 0.4), (d.heatExMul = 0.4)),
        i("unstoppable_courier") && ((d.speedMul = 1.15), (d.kbMul = 0.2), (d.slickMul *= 0.4)),
        i("golden_route") && ((d.coinGold = 0.45), (d.bonusContract = 0)),
        d
      );
    },
    eligible(e, a, s = xs(e)) {
      const i = SKILLS[a];
      return !(
        !i ||
        Ii(e.skills, a) ||
        (i.prereq && !e.skills.includes(i.prereq)) ||
        (i.base && e.skills.some((o) => SKILLS[o].base && o !== a)) ||
        (i.req && !s[i.req])
      );
    },
    eligibleEvos(e) {
      const a = new Set();
      return (
        e.evos.forEach((s) => {
          const i = EVOLUTIONS[s];
          (a.add(i.a), a.add(i.b));
        }),
        EVO_LIST.filter((s) => !e.evos.includes(s.id) && Ii(e.skills, s.a) && Ii(e.skills, s.b) && !a.has(s.a) && !a.has(s.b)).map((s) => s.id)
      );
    },
    offer(e, { ensureAttack: a = !1 } = {}) {
      const s = e.srng,
        i = xs(e),
        o = [],
        d = this.eligibleEvos(e);
      d.length && o.push(d[Math.floor(s.next() * d.length)]);
      let m = SKILL_LIST.filter((v) => this.eligible(e, v.id, i)).map((v) => v.id);
      const R = (v) => {
        const f = {};
        v.forEach((M) => {
          const t = SKILLS[M].rarity;
          f[t] = (f[t] || 0) + 1;
        });
        const S = v.map((M) => Jr[SKILLS[M].rarity].w / f[SKILLS[M].rarity]);
        let y = s.next() * S.reduce((M, t) => M + t, 0);
        for (let M = 0; M < v.length; M++) if (((y -= S[M]), y <= 0)) return v[M];
        return v[v.length - 1];
      };
      if (a && !o.length) {
        const v = m.filter((f) => SKILLS[f].cat === "attack");
        if (v.length) {
          const f = R(v);
          (o.push(f), (m = m.filter((S) => S !== f)));
        }
      }
      for (; o.length < 3 && m.length; ) {
        const v = R(m);
        (o.push(v), (m = m.filter((f) => f !== v)));
      }
      return (o.length || o.push(Ci.id), o);
    },
    kindOf(e) {
      return EVOLUTIONS[e] ? "evo" : e === Ci.id ? "fallback" : "skill";
    },
    apply(e, a) {
      const s = this.kindOf(a),
        i = GS.player;
      (s === "evo" ? e.evos.push(a) : s === "skill" && e.skills.push(a),
        (e.mods = this.compute(e.skills, e.evos)),
        Game.recalc(),
        s === "fallback"
          ? ((i.hp = Math.min(i.maxHp, i.hp + i.maxHp * 0.2)), (i.pkgHp = Math.min(i.pkgMax, i.pkgHp + i.pkgMax * 0.1)))
          : a === "reinforced_helmet"
            ? (i.hp = Math.min(i.maxHp, i.hp + 25))
            : a === "iron_courier"
              ? (i.hp = Math.min(i.maxHp, i.hp + 40))
              : (i.hp = Math.min(i.hp, i.maxHp)),
        (a === "emergency_shield" || a === "guardian_protocol") && ((i.shield = !0), (i.shieldCd = e.mods.shieldCd)),
        a === "second_choice" && (e.rerolls += 1),
        a === "time_extension" && (e.timer += 8),
        Fx.ring(i.x, i.y - 8, s === "evo" ? "#b78cff" : "#ffd166", s === "evo" ? 52 : 36),
        Audio.play("skill"));
    },
  };
export const Pi = 100;
const yl = [
    { from: 1, to: 3, route: 120, combat: 80, firstPicks: 1, target: [2, 3] },
    { from: 4, to: 6, route: 140, combat: 60, firstPicks: 2, target: [3, 4] },
    { from: 7, to: 9, route: 220, combat: 80, firstPicks: 2, target: [4, 5] },
    { from: 10, to: 11, route: 300, combat: 100, firstPicks: 2, target: [5, 6] },
    { from: 12, to: 12, route: 400, combat: 100, firstPicks: 2, target: [6, 7] },
  ];
const Sl = 0.15;
const bl = 0.25;
const Rl = 0.1;
const _l = 3;
const vl = (e) => yl.find((a) => e >= a.from && e <= a.to);
export function El(e, a) {
  const s = vl(e.local || e.n),
    i = a.segs.filter((f, S) => S > 0 && S < a.segs.length - 1 && f.name !== "BOSS_ARENA"),
    o = a.checkpoint ? Math.round(s.route * bl) : 0,
    d = (a.drops || []).length - 1,
    m = d > 0 ? (s.route * Sl) / d : 0,
    R = (s.route - o - m * d) / Math.max(1, i.length),
    v = a.segs.reduce((f, S) => f + S.enemies.reduce((y, M) => y + (ENEMIES[ENEMY_BY_SHORT[M]].elite ? _l : 1), 0), 0);
  return { row: s, seg: R, cp: o, drop: m, risky: Math.round(s.route * Rl), killUnit: v ? s.combat / v : 0, routeSegIdx: new Set(i.map((f) => f.idx)) };
}
