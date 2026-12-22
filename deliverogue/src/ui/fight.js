import { Art } from "../render/facade.js";
import { themeOf } from "../data/world.js";
import { esc } from "../data/cosmetics.js";
import { ENEMIES, ENEMY_BY_SHORT } from "../data/enemies.js";
import { EVOLUTIONS, SKILLS } from "../data/skills.js";
import { Ci, Save } from "../core/save.js";
import { Bus, GS } from "../core/state.js";
import { Modes } from "../core/modes.js";
import { Ads, kt } from "../core/platform.js";
import { Audio } from "../core/audio.js";
import { Input } from "../core/input.js";
import { txt } from "../core/i18n.js";
import { SkillMgr } from "../core/skills.js";
import { Game } from "../core/game.js";
import { button, fmt } from "./widgets.js";
import { Modal } from "./modal.js";
import { UI } from "./app.js";

function ql() {
  const e = Save.data.settings,
    a = !!navigator.vibrate;
  return ["music", "sfx", "shake", "vibe"]
    .map(
      (s) =>
        `<div class="set"><span>${txt("s_" + s)}${s === "vibe" && !a ? ` <span class="small muted">${txt("s_noVibe")}</span>` : ""}</span><button class="tog ${e[s] ? "on" : ""}" data-a="tog" data-k="${s}" aria-label="${txt("s_" + s)}"></button></div>`,
    )
    .join("");
}
export const FightScene = {
    id: "FightScene",
    hub: !1,
    canvas: "game",
    engine: "game",
    enter(e, a) {
      (document.getElementById("pauseBtn").classList.add("show"),
        Modal.setHandler((s, i) => this.onAction(s, i, e)),
        (e.offBus = [
          Bus.on("pick", (s) => this.showSkillPick(s)),
          Bus.on("resume", () => Modal.close()),
          Bus.on("end", (s) => this.onEnd(s, e)),
          Bus.on("revive", (s) => this.showRevive(s)),
          Bus.on("discover", (s) => UI.toast(txt("bookAdded", ENEMIES[s].name))),
        ]),
        (e.params = a),
        this.startRun(a.chapter || 1, e));
    },
    startRun(e, a) {
      const s = a.params || {};
      if (s.mode && s.mode !== "campaign") {
        const o = Modes.spec(s);
        if (!o) {
          UI.go("RunPrep", { mode: s.mode });
          return;
        }
        ((GS.parts.length = 0), (GS.floats.length = 0));
        const d = Game.start(o.n, o.opts);
        ((a.chapter = o.n), Modes.started(d), s.fresh && (a.params = Object.assign({}, s, { fresh: !1 })), this.showIntro(d));
        return;
      }
      if (e < 1 || e > Save.data.unlocked) {
        UI.go("RunPrep", { chapter: e });
        return;
      }
      ((GS.parts.length = 0), (GS.floats.length = 0));
      const i = Game.start(e);
      ((a.chapter = e), (UI.state.prepChapter = e), this.showIntro(i));
    },
    modeIntro(e) {
      if (e.mode === "campaign") return "";
      const a = e.ctx || {},
        s = [];
      return (
        e.mode === "endless" && s.push(txt("endlessDelivery", a.k), txt("endlessCurve", Math.round(a.curve.hp * 100), Math.round(a.curve.dmg * 100))),
        e.mode === "bossRush" && s.push(txt("rushStep", a.i + 1, Save.data.modes.rush.chain ? Save.data.modes.rush.chain.list.length : "?")),
        e.mode === "nightmare" && s.push(txt("nmIntro")),
        e.mode === "timeAttack" && s.push(txt("taIntro")),
        e.mode === "daily" && s.push(a.mods.length ? a.mods.map((i) => "⚑ " + txt("mod_" + i)).join(" · ") : txt("dailyNoMods")),
        e.freeSkill && s.push("✦ " + txt("freeSkill")),
        `<div class="tip mode-tip" data-mode="${e.mode}"><b>${txt("mode_" + e.mode)}</b><br>${s.join("<br>")}</div>`
      );
    },
    showIntro(e) {
      const a = e.ch,
        s = a.intro
          .map((o) => {
            const d = ENEMIES[ENEMY_BY_SHORT[o]];
            return `<div class="newe">${Art.portraitImg(o)}<div class="tx"><b style="color:var(--gold)">${txt("newEnemy")}${d.elite ? " · " + txt("elite") : ""}: ${d.name}</b><br>${d.desc}</div></div>`;
          })
          .join(""),
        i = [];
      (a.n === 1 && i.push(txt("tut_move"), txt("tut_pickup"), txt("tut_time")),
        a.cp && i.push(txt("tut_check")),
        a.n <= 2 && i.push(txt("tut_fire")),
        Modal.open(
          `<div class="intro"><div class="tagline">${themeOf(a.ep).name.toLocaleUpperCase("tr")} · ${txt("chapter").toUpperCase()} ${a.local}</div><div class="big" style="margin:4px 0 8px">${esc(a.name)}</div>
      <div class="row" style="background:rgba(0,0,0,.28);border-radius:12px;padding:8px"><img src="${Art.url(Art.pkgIcon(e.pkg.id, 32))}" width="32" height="32"><div><b style="color:${e.pkg.color}">${txt("pkg_" + e.pkg.id)}${e.pkg.shownAs ? " → " + txt("pkg_" + e.pkg.ruleId) : ""}</b><div class="small" style="color:var(--cream2)">${txt("pkgd_" + e.pkg.ruleId)}</div></div></div>
      <div class="small" style="margin-top:6px;color:var(--gold);font-weight:800">${txt("chapterType")}: ${txt("ctype_" + a.type)}${a.boss ? ` · ${txt("bossFight")}: ${ENEMIES[a.boss].name}` : ""}${GS.world.drops.length > 1 ? ` · ${txt("deliveries")}: ${GS.world.drops.length}` : ""}</div>
      <div class="kv" style="margin-top:8px"><div><span>${txt("timer")}</span><b>${a.timer} sn</b></div><div><span>${txt("fastTarget")}</span><b>${a.fast} sn</b></div>
      <div><span>${txt("enemies")}</span><b>${a.enemies}</b></div><div><span>${txt("skillPicks")}</span><b>${a.picks} + ${txt("runXpShort")}</b></div></div>
      ${this.modeIntro(e)}${s}${i.length ? `<div class="tip">💡 ${i.join("<br>💡 ")}</div>` : ""}
      <button class="btn mint wide" style="margin-top:12px" data-a="begin">${txt("begin")} ▶</button></div>`,
          "intro",
        ));
    },
    showSkillPick(e) {
      const a = GS.run;
      if (!a || a.state !== "pick") return;
      const s = e.kind || a.pickKind,
        i =
          s === "level"
            ? `▲ ${txt("levelUpTitle", a.level)}`
            : `${txt("chooseSkill")} <span class="muted" style="font-size:14px">${txt("skillOf", a.pickIdx + 1, a.pickTotal)}</span>`,
        o = a.offer
          .map((f) => {
            const S = SkillMgr.kindOf(f);
            if (S === "evo") {
              const t = EVOLUTIONS[f];
              return `<button class="skill evo" data-a="pickskill" data-id="${f}"><span class="sk-evo">★</span><div><div class="nm">${t.name}</div>
          <span class="cat cat-evo">${txt("evolution")}</span> <span class="small muted">${SKILLS[t.a].name} + ${SKILLS[t.b].name}</span><div class="ds">${t.desc}</div></div></button>`;
            }
            if (S === "fallback")
              return `<button class="skill fb" data-a="pickskill" data-id="${f}"><span class="sk-evo">✚</span><div><div class="nm">${Ci.name}</div><span class="cat cat-utility">${txt("cat_utility")}</span><div class="ds">${Ci.desc}</div></div></button>`;
            const y = SKILLS[f],
              M = SkillMgr.count(a.skills, f);
            return `<button class="skill rar-${y.rarity}" data-a="pickskill" data-id="${f}"><img src="${Art.url(Art.skillIcon(f))}"><div><div class="nm">${y.name}</div>
        <span class="cat cat-${y.cat}">${txt("cat_" + y.cat)}</span> <span class="rar rar-${y.rarity}">${txt("rar_" + y.rarity)}</span>${y.max > 1 ? ` <span class="small muted">${txt("stack", M + 1, y.max)}</span>` : ""}<div class="ds">${y.desc}</div></div></button>`;
          })
          .join(""),
        d =
          a.skills.length || a.evos.length
            ? `<div class="small muted" style="text-align:center;margin-top:2px">${a.skills
                .map((f) => SKILLS[f].name)
                .concat(a.evos.map((f) => "★ " + EVOLUTIONS[f].name))
                .join(" · ")}</div>`
            : "",
        m = `<button class="btn alt wide sk-reroll" data-a="reroll" ${a.rerolls > 0 ? "" : "disabled"}>↻ ${txt("reroll")} <span class="small">(${a.rerolls})</span></button>`,
        R = kt.rerollCost(a),
        v =
          a.rerolls > 0
            ? ""
            : (Ads.canReroll(a) ? `<button class="btn mint wide sk-reroll" data-a="adreroll">▶ ${txt("ad_reroll")}</button>` : "") +
              (R != null
                ? `<button class="btn alt wide sk-reroll" data-a="coinreroll" ${kt.canReroll(a) ? "" : "disabled"}>↻ ${txt("coinReroll", fmt(R))}</button>`
                : "");
      Modal.open(`<h2>${i}</h2><div class="sub">${txt(s === "level" ? "levelUpSub" : "pickSub")}</div>${o}${m}${v}${d}`, "pick");
    },
    showRevive(e) {
      Modal.open(
        `<h2>${txt("reviveT")}</h2><div class="sub">${txt("fail_" + e.reason)}</div><p class="small" style="text-align:center">${txt("reviveSub")}</p>
      <button class="btn mint wide" data-a="adrevive">▶ ${txt("ad_revive")}</button><button class="btn red wide" data-a="giveup">${txt("giveUp")}</button>`,
        "revive",
      );
    },
    showPause() {
      const e = GS.run && (GS.run.mode === "endless" || GS.run.mode === "bossRush");
      Modal.open(
        `<h2>❚❚ ${txt("paused")}</h2><button class="btn mint wide" data-a="resume">▶ ${txt("resume")}</button>
      <div style="margin:8px 0">${ql()}</div>
      <div class="row">${e ? "" : `<button class="btn alt" style="flex:1" data-a="restart">↻ ${txt("restart")}</button>`}<button class="btn red" style="flex:1" data-a="quitask">✕ ${txt(e ? "quitChain" : "quitRun")}</button></div>`,
        "pause",
      );
    },
    togglePause() {
      const e = GS.run;
      e && (Modal.kind === "pause" ? (Modal.close(), Game.pause(!1)) : !Modal.kind && e.state === "play" && !e.paused && Game.pause(!0) && this.showPause());
    },
    onAction(e, a, s) {
      switch (e) {
        case "__back":
          return (Modal.kind === "pause" ? (Modal.close(), Game.pause(!1)) : Modal.kind === "revive" && !s.reviving && (Modal.close(), Game.declineRevive()), !0);
        case "begin":
          (Modal.close(), Game.beginPicks());
          break;
        case "pickskill":
          Modal.kind === "pick" && (Modal.close(), Game.choose(a.dataset.id) || this.showSkillPick({}));
          break;
        case "reroll":
          Modal.kind === "pick" && Game.reroll();
          break;
        case "coinreroll":
          Modal.kind === "pick" && kt.reroll(GS.run) && (UI.refreshChrome(), Game.reroll());
          break;
        case "adreroll":
          if (Modal.kind === "pick") {
            const i = GS.run;
            Ads.reroll(i).then((o) => {
              GS.run !== i || i.state !== "pick" || (o.ok ? Game.reroll() : (UI.toast(txt("ad_failed")), this.showSkillPick({ kind: i.pickKind })));
            });
          }
          break;
        case "adrevive": {
          const i = GS.run;
          if (Modal.kind !== "revive" || s.reviving) break;
          ((s.reviving = !0),
            Ads.revive(i, () => Game.revive()).then((o) => {
              ((s.reviving = !1), GS.run === i && (o.ok ? (Modal.close(), UI.toast(txt("revived"))) : (UI.toast(txt("ad_failed")), Modal.close(), Game.declineRevive())));
            }));
          break;
        }
        case "giveup":
          Modal.kind === "revive" && !s.reviving && (Modal.close(), Game.declineRevive());
          break;
        case "resume":
          (Modal.close(), Game.pause(!1));
          break;
        case "restart":
          Modal.confirm(
            txt("restart") + "?",
            txt("restart"),
            () => {
              const i = GS.run.n;
              (Game.quit(), this.startRun(i, s));
            },
            { onCancel: () => this.showPause() },
          );
          break;
        case "quitask": {
          const i = GS.run && GS.run.mode,
            o = i === "endless" || i === "bossRush";
          Modal.confirm(
            txt(o ? "quitChainQ" : "quitQ"),
            txt(o ? "quitChain" : "quitRun"),
            () => {
              const d = GS.run,
                m = d ? d.n : s.chapter;
              (d && (Modes.quit(d), Game.quit()),
                (GS.run = null),
                UI.go("RunPrep", i && i !== "campaign" ? { mode: i, chapter: i === "nightmare" ? m : void 0 } : { chapter: m }));
            },
            { onCancel: () => this.showPause() },
          );
          break;
        }
      }
      return !0;
    },
    onEnd(e, a) {
      a.alive && UI.go("RunSummary", { run: e, params: a.params });
    },
    back() {
      return (this.togglePause(), !0);
    },
    exit(e) {
      ((e.offBus || []).forEach((s) => s()), Modal.close(), Modal.setHandler(null), document.getElementById("pauseBtn").classList.remove("show"));
      const a = document.getElementById("hint");
      (a && a.classList.remove("show"), Input.reset(), GS.run && !GS.run.ended && (Modes.quit(GS.run), Game.quit()), Audio.init());
    },
  };
export const Ks = (e) =>
    Ads.canDouble(e)
      ? `<div class="rs-ad">${button(`▶ ${txt("ad_double", fmt(Ads.doubleAmount(e)))}`, 'data-a="addouble"', "teal", "sm")}</div>`
      : e.adDoubled
        ? `<div class="rs-ad"><span class="rs-b gold">${txt("ad_doubled", fmt(e.adDoubled))}</span></div>`
        : "";
export function Ys(e, a) {
  ((e.disabled = !0),
    Ads.delivery(a).then((s) => {
      const i = e.closest(".rs-ad");
      s.ok
        ? (Audio.play("coin"), UI.refreshChrome(), i && (i.innerHTML = `<span class="rs-b gold">${txt("ad_doubled", fmt(a.adDoubled))}</span>`))
        : (UI.toast(txt("ad_failed")), (e.disabled = !Ads.canDouble(a)));
    }));
}
