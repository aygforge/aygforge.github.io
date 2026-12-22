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
import { icon } from "./icons.js";
import { phaseGem, riderShot } from "../art/index.js";
import { Modal } from "./modal.js";
import { UI } from "./app.js";

function ql() {
  const e = Save.data.settings,
    a = !!navigator.vibrate;
  return ["music", "sfx", "shake", "vibe"]
    .map(
      (s) =>
        `<div class="set">${icon({ music: "sound", sfx: "bolt", shake: "warn", vibe: "gamepad" }[s])}<span>${txt("s_" + s)}${s === "vibe" && !a ? ` <span class="small muted">${txt("s_noVibe")}</span>` : ""}</span><button class="tog ${e[s] ? "on" : ""}" data-a="tog" data-k="${s}" aria-label="${txt("s_" + s)}"></button></div>`,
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
          Bus.on("discover", (s) => UI.toast(txt("bookAdded", ENEMIES[s].name), "book")),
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
        e.mode === "daily" && s.push(a.mods.length ? a.mods.map((i) => icon("mod") + txt("mod_" + i)).join(" ") : txt("dailyNoMods")),
        e.freeSkill && s.push(icon("spark") + txt("freeSkill")),
        `<div class="tip mode-tip" data-mode="${e.mode}"><b>${txt("mode_" + e.mode)}</b><br>${s.join("<br>")}</div>`
      );
    },
    showIntro(e) {
      const a = e.ch,
        th = themeOf(a.ep),
        foe = (o) => {
          const d = ENEMIES[ENEMY_BY_SHORT[o]];
          return `<div class="newe ${d.elite ? "el" : ""}"><span class="ne-pic">${Art.img(Art.creature(o))}</span><div class="tx"><small>${txt("newEnemy")}${d.elite ? " · " + txt("elite") : ""}</small><b>${d.name}</b><p>${d.desc}</p></div></div>`;
        },
        s = a.intro.map(foe).join(""),
        boss = a.boss && ENEMIES[a.boss],
        i = [];
      (a.n === 1 && i.push(txt("tut_move"), txt("tut_pickup"), txt("tut_time")),
        a.cp && i.push(txt("tut_check")),
        a.n <= 2 && i.push(txt("tut_fire")),
        Modal.open(
          `<div class="in-top"><span class="in-em">${icon(th.icon)}</span><div><div class="tagline">${th.name} · ${txt("chapter")} ${a.local}</div><div class="big">${esc(a.name)}</div></div></div>
      <div class="scroll in-body">
      ${boss ? `<div class="in-boss"><span class="in-bp">${Art.img(Art.creature(boss.short))}</span><div><small>${txt("bossFight")}</small><b>${boss.name}</b><span class="in-ph">${[0, 1, 2].map((k) => Art.img(phaseGem(1, k))).join("")}</span></div></div>` : ""}
      <div class="in-pkg"><span class="in-pi">${Art.img(Art.pkgIcon(e.pkg.id, 40))}</span><div><b style="color:${e.pkg.color}">${txt("pkg_" + e.pkg.id)}${e.pkg.shownAs ? icon("arrow") + txt("pkg_" + e.pkg.ruleId) : ""}</b><small>${txt("pkgd_" + e.pkg.ruleId)}</small></div></div>
      <div class="in-type">${txt("chapterType")}: <b>${txt("ctype_" + a.type)}</b>${GS.world.drops.length > 1 ? ` · ${txt("deliveries")}: <b>${GS.world.drops.length}</b>` : ""}</div>
      <div class="kv"><div>${icon("clock")}<span>${txt("timer")}</span><b>${a.timer} sn</b></div><div>${icon("star")}<span>${txt("fastTarget")}</span><b>${a.fast} sn</b></div>
      <div>${icon("skull")}<span>${txt("enemies")}</span><b>${a.enemies}</b></div><div>${icon("spark")}<span>${txt("skillPicks")}</span><b>${a.picks} + ${txt("runXpShort")}</b></div></div>
      ${this.modeIntro(e)}${s}${i.length ? `<div class="tip">${i.map((q) => `<p>${icon("tip")}<span>${q}</span></p>`).join("")}</div>` : ""}</div>
      <button class="btn mint wide" data-a="begin">${txt("begin")}${icon("play")}</button>`,
          "intro",
          "intro",
        ));
    },
    showSkillPick(e) {
      const a = GS.run;
      if (!a || a.state !== "pick") return;
      const s = e.kind || a.pickKind,
        i =
          s === "level"
            ? `${icon("up")}<span>${txt("levelUpTitle", a.level)}</span>`
            : `<span>${txt("chooseSkill")}</span><em>${txt("skillOf", a.pickIdx + 1, a.pickTotal)}</em>`,
        row = (cls, id, img, name, tags, desc) =>
          `<button class="skill ${cls}" data-a="pickskill" data-id="${id}"><span class="sk-pic">${img}</span><div><div class="nm">${name}</div><div class="tg">${tags}</div><div class="ds">${desc}</div></div></button>`,
        o = a.offer
          .map((f) => {
            const S = SkillMgr.kindOf(f);
            if (S === "evo") {
              const t = EVOLUTIONS[f];
              return row("evo", f, Art.img(Art.skillIcon(f, 48)), t.name, `<span class="cat cat-evo">${txt("evolution")}</span><small>${SKILLS[t.a].name} + ${SKILLS[t.b].name}</small>`, t.desc);
            }
            if (S === "fallback") return row("fb", f, `<span class="fb-ic">${icon("cross")}</span>`, Ci.name, `<span class="cat cat-utility">${txt("cat_utility")}</span>`, Ci.desc);
            const y = SKILLS[f],
              M = SkillMgr.count(a.skills, f);
            return row(
              `rar-${y.rarity}`,
              f,
              Art.img(Art.skillIcon(f, 48)),
              y.name,
              `<span class="cat cat-${y.cat}">${txt("cat_" + y.cat)}</span><span class="rar rar-${y.rarity}">${txt("rar_" + y.rarity)}</span>${y.max > 1 ? `<small>${txt("stack", M + 1, y.max)}</small>` : ""}`,
              y.desc,
            );
          })
          .join(""),
        d =
          a.skills.length || a.evos.length
            ? `<div class="sk-owned">${[...new Set(a.skills)]
                .map((f) => `<span title="${esc(SKILLS[f].name)}">${Art.img(Art.skillIcon(f, 24))}${SkillMgr.count(a.skills, f) > 1 ? `<b>${SkillMgr.count(a.skills, f)}</b>` : ""}</span>`)
                .concat(a.evos.map((f) => `<span class="ev" title="${esc(EVOLUTIONS[f].name)}">${Art.img(Art.skillIcon(f, 24))}</span>`))
                .join("")}</div>`
            : "",
        m = `<button class="btn alt wide sk-reroll" data-a="reroll" ${a.rerolls > 0 ? "" : "disabled"}>${icon("retry")}${txt("reroll")} <small>(${a.rerolls})</small></button>`,
        R = kt.rerollCost(a),
        v =
          a.rerolls > 0
            ? ""
            : (Ads.canReroll(a) ? `<button class="btn mint wide sk-reroll" data-a="adreroll">${icon("ad")}${txt("ad_reroll")}</button>` : "") +
              (R != null
                ? `<button class="btn alt wide sk-reroll" data-a="coinreroll" ${kt.canReroll(a) ? "" : "disabled"}>${icon("coin")}${txt("coinReroll", fmt(R))}</button>`
                : "");
      Modal.open(`<h2>${i}</h2><div class="sub">${txt(s === "level" ? "levelUpSub" : "pickSub")}</div><div class="scroll sk-list">${o}</div>${m}${v}${d}`, "pick", s === "level" ? "pick lvl" : "pick");
    },
    showRevive(e) {
      const sel = Save.data.cosmetics.selected;
      Modal.open(
        `<h2>${icon("heart")}<span>${txt("reviveT")}</span></h2><div class="rv-pic">${Art.img(riderShot(sel, 0, "defeat", 3), "", 1)}</div><div class="rs-reason">${txt("fail_" + e.reason)}</div><p class="note">${txt("reviveSub")}</p>
      <button class="btn mint wide" data-a="adrevive">${icon("ad")}${txt("ad_revive")}</button><button class="btn red wide" data-a="giveup">${txt("giveUp")}</button>`,
        "revive",
        "revive",
      );
    },
    showPause() {
      const e = GS.run && (GS.run.mode === "endless" || GS.run.mode === "bossRush");
      Modal.open(
        `<h2>${icon("pause")}<span>${txt("paused")}</span></h2><button class="btn mint wide big" data-a="resume">${icon("play")}${txt("resume")}</button>
      <div class="sets">${ql()}</div>
      <div class="row">${e ? "" : `<button class="btn alt" data-a="restart">${icon("retry")}${txt("restart")}</button>`}<button class="btn red" data-a="quitask">${icon("close")}${txt(e ? "quitChain" : "quitRun")}</button></div>`,
        "pause",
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
              GS.run !== i || i.state !== "pick" || (o.ok ? Game.reroll() : (UI.toast(txt("ad_failed"), "warn"), this.showSkillPick({ kind: i.pickKind })));
            });
          }
          break;
        case "adrevive": {
          const i = GS.run;
          if (Modal.kind !== "revive" || s.reviving) break;
          ((s.reviving = !0),
            Ads.revive(i, () => Game.revive()).then((o) => {
              ((s.reviving = !1), GS.run === i && (o.ok ? (Modal.close(), UI.toast(txt("revived"), "heart")) : (UI.toast(txt("ad_failed"), "warn"), Modal.close(), Game.declineRevive())));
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
      ? `<div class="rs-ad">${button(`${icon("ad")}${txt("ad_double", fmt(Ads.doubleAmount(e)))}`, 'data-a="addouble"', "teal", "sm")}</div>`
      : e.adDoubled
        ? `<div class="rs-ad"><span class="rs-b gold">${txt("ad_doubled", fmt(e.adDoubled))}</span></div>`
        : "";
export function Ys(e, a) {
  ((e.disabled = !0),
    Ads.delivery(a).then((s) => {
      const i = e.closest(".rs-ad");
      s.ok
        ? (Audio.play("coin"), UI.refreshChrome(), i && (i.innerHTML = `<span class="rs-b gold">${txt("ad_doubled", fmt(a.adDoubled))}</span>`))
        : (UI.toast(txt("ad_failed"), "warn"), (e.disabled = !Ads.canDouble(a)));
    }));
}
